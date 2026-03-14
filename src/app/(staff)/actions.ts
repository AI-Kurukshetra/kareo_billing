"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  generateDenialPrediction,
  type DenialPredictionResult,
} from "@/lib/ai-denial-prediction";
import { generateCodingSuggestions } from "@/lib/ai-coding-suggestions";
import { initialActionState, type ActionState } from "@/lib/form-state";
import { getStaffContext } from "@/lib/staff-data";

const APPOINTMENT_STATUSES = ["scheduled", "checked_in", "completed", "cancelled", "no_show"] as const;
const ENCOUNTER_STATUSES = ["draft", "ready_for_coding", "ready_for_claim", "billed", "closed"] as const;
const CLAIM_STATUSES = [
  "draft",
  "ready_for_review",
  "ready_to_submit",
  "submitted",
  "accepted",
  "in_process",
  "denied",
  "partially_paid",
  "paid",
  "closed",
] as const;
const DENIAL_STATUSES = ["new", "investigating", "corrected", "appeal_ready", "resubmitted", "resolved"] as const;
const PRIOR_AUTH_STATUSES = ["requested", "pending", "approved", "denied", "expired"] as const;
const WORKFLOW_RULE_STATUSES = ["draft", "active", "paused"] as const;

function compactString(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? value[0] ?? null : value;
}

function buildReference(prefix: string) {
  const stamp = Date.now().toString().slice(-8);
  return `${prefix}-${stamp}`;
}

function success(message: string): ActionState {
  return { status: "success", message };
}

function failure(message: string): ActionState {
  return { status: "error", message };
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function parsePositiveInteger(value: string, label: string) {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${label} must be a whole number greater than 0.`);
  }

  return parsed;
}

function parseAmount(value: string, label: string) {
  const parsed = Number(value);

  if (Number.isNaN(parsed) || parsed < 0) {
    throw new Error(`${label} must be 0 or greater.`);
  }

  return parsed;
}

function roundAmount(value: number) {
  return Math.round(value * 100) / 100;
}

function parseDateString(value: string, label: string) {
  if (!value) {
    throw new Error(`${label} is required.`);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`${label} is invalid.`);
  }

  return date;
}

function parseJsonValue<T>(value: string, label: string, fallback: T) {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    throw new Error(`${label} must be valid JSON.`);
  }
}

function normalizeFileName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
}

async function ensureRecord(
  table: string,
  id: string,
  practiceId: string,
  select = "id",
) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from(table)
    .select(select)
    .eq("id", id)
    .eq("practice_id", practiceId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    throw new Error(`Unable to find the requested ${table.replaceAll("_", " ")} record.`);
  }

  return data;
}

async function runAction(work: () => Promise<ActionState>) {
  try {
    return await work();
  } catch (error) {
    return failure(error instanceof Error ? error.message : "Something went wrong.");
  }
}

async function writeAuditLog(
  supabase: Awaited<ReturnType<typeof createClient>>,
  {
    practiceId,
    actorUserId,
    entityType,
    entityId,
    action,
    details,
  }: {
    practiceId: string;
    actorUserId: string;
    entityType: string;
    entityId: string;
    action: string;
    details?: Record<string, unknown>;
  },
) {
  const { error } = await supabase.from("audit_logs").insert({
    practice_id: practiceId,
    actor_user_id: actorUserId,
    entity_type: entityType,
    entity_id: entityId,
    action,
    details: details ?? {},
  });

  if (error) {
    throw new Error(error.message);
  }
}

async function recalculatePatientLedger(
  supabase: Awaited<ReturnType<typeof createClient>>,
  practiceId: string,
  patientId: string,
) {
  const [{ data: claims, error: claimError }, { data: payments, error: paymentError }] =
    await Promise.all([
      supabase
        .from("claims")
        .select("patient_responsibility_amount, expected_payment_amount")
        .eq("practice_id", practiceId)
        .eq("patient_id", patientId),
      supabase
        .from("payments")
        .select("source, amount, received_at")
        .eq("practice_id", practiceId)
        .eq("patient_id", patientId),
    ]);

  if (claimError) {
    throw new Error(claimError.message);
  }

  if (paymentError) {
    throw new Error(paymentError.message);
  }

  const totalPatientResponsibility = roundAmount(
    (claims ?? []).reduce((total, claim) => total + Number(claim.patient_responsibility_amount ?? 0), 0),
  );
  const totalInsuranceResponsibility = roundAmount(
    (claims ?? []).reduce((total, claim) => total + Number(claim.expected_payment_amount ?? 0), 0),
  );
  const totalPatientPayments = roundAmount(
    (payments ?? [])
      .filter((payment) => payment.source === "patient")
      .reduce((total, payment) => total + Number(payment.amount ?? 0), 0),
  );
  const totalPayerPayments = roundAmount(
    (payments ?? [])
      .filter((payment) => payment.source === "payer")
      .reduce((total, payment) => total + Number(payment.amount ?? 0), 0),
  );
  const patientBalance = roundAmount(Math.max(totalPatientResponsibility - totalPatientPayments, 0));
  const insuranceBalance = roundAmount(Math.max(totalInsuranceResponsibility - totalPayerPayments, 0));
  const balanceAmount = roundAmount(patientBalance + insuranceBalance);
  const lastPaymentAt =
    (payments ?? [])
      .map((payment) => payment.received_at)
      .filter(Boolean)
      .sort()
      .at(-1) ?? null;

  const { error: ledgerError } = await supabase.from("patient_ledgers").upsert(
    {
      practice_id: practiceId,
      patient_id: patientId,
      balance_amount: balanceAmount,
      insurance_balance_amount: insuranceBalance,
      patient_balance_amount: patientBalance,
      last_payment_at: lastPaymentAt,
    },
    { onConflict: "patient_id" },
  );

  if (ledgerError) {
    throw new Error(ledgerError.message);
  }
}

async function recalculateClaimPaymentState(
  supabase: Awaited<ReturnType<typeof createClient>>,
  practiceId: string,
  claimId: string,
  actorUserId: string,
) {
  const [{ data: claim, error: claimError }, { data: payments, error: paymentsError }] =
    await Promise.all([
      supabase
        .from("claims")
        .select("id, status, claim_number, total_charge_amount, patient_responsibility_amount, expected_payment_amount")
        .eq("practice_id", practiceId)
        .eq("id", claimId)
        .single(),
      supabase
        .from("payments")
        .select("amount")
        .eq("practice_id", practiceId)
        .eq("claim_id", claimId),
    ]);

  if (claimError || !claim) {
    throw new Error(claimError?.message ?? "Claim not found for payment update.");
  }

  if (paymentsError) {
    throw new Error(paymentsError.message);
  }

  const totalPaid = roundAmount(
    (payments ?? []).reduce((total, payment) => total + Number(payment.amount ?? 0), 0),
  );
  const paymentTarget = roundAmount(
    Number(claim.patient_responsibility_amount ?? 0) + Number(claim.expected_payment_amount ?? 0),
  );

  let nextStatus: string | null = null;

  if (paymentTarget > 0 && totalPaid >= paymentTarget) {
    nextStatus = "paid";
  } else if (totalPaid > 0) {
    nextStatus = "partially_paid";
  }

  if (!nextStatus || nextStatus === claim.status) {
    return;
  }

  const { error: updateError } = await supabase
    .from("claims")
    .update({ status: nextStatus })
    .eq("id", claim.id)
    .eq("practice_id", practiceId);

  if (updateError) {
    throw new Error(updateError.message);
  }

  const { error: eventError } = await supabase.from("claim_status_events").insert({
    practice_id: practiceId,
    claim_id: claim.id,
    status: nextStatus,
    note:
      nextStatus === "paid"
        ? `Claim ${claim.claim_number} reached paid status after payment posting.`
        : `Claim ${claim.claim_number} moved to partially paid after payment posting.`,
    actor_user_id: actorUserId,
  });

  if (eventError) {
    throw new Error(eventError.message);
  }
}

export async function createPatientAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();

    const firstName = compactString(formData.get("first_name"));
    const lastName = compactString(formData.get("last_name"));
    const dateOfBirth = compactString(formData.get("date_of_birth"));
    const email = compactString(formData.get("email"));

    if (!firstName || !lastName || !dateOfBirth) {
      return failure("First name, last name, and date of birth are required.");
    }

    const dob = parseDateString(dateOfBirth, "Date of birth");

    if (dob > new Date()) {
      return failure("Date of birth cannot be in the future.");
    }

    if (email && !isValidEmail(email)) {
      return failure("Email must be valid if provided.");
    }

    const { data: patient, error } = await supabase
      .from("patients")
      .insert({
        practice_id: context.practiceId,
        medical_record_number: buildReference("MRN"),
        first_name: firstName,
        last_name: lastName,
        date_of_birth: dateOfBirth,
        sex: compactString(formData.get("sex")) || null,
        preferred_language: compactString(formData.get("preferred_language")) || null,
        email: email || null,
        phone: compactString(formData.get("phone")) || null,
        billing_status: "active",
        patient_since: new Date().toISOString().slice(0, 10),
      })
      .select("id")
      .single();

    if (error || !patient) {
      throw new Error(error?.message ?? "Failed to create patient.");
    }

    const { error: contactError } = await supabase.from("patient_contacts").upsert(
      {
        practice_id: context.practiceId,
        patient_id: patient.id,
        address_line_1: compactString(formData.get("address_line_1")) || null,
        city: compactString(formData.get("city")) || null,
        state: compactString(formData.get("state")) || null,
        postal_code: compactString(formData.get("postal_code")) || null,
        emergency_contact_name: compactString(formData.get("emergency_contact_name")) || null,
        emergency_contact_phone: compactString(formData.get("emergency_contact_phone")) || null,
        guarantor_name: compactString(formData.get("guarantor_name")) || null,
        guarantor_relationship: compactString(formData.get("guarantor_relationship")) || null,
      },
      { onConflict: "patient_id" },
    );

    if (contactError) {
      throw new Error(contactError.message);
    }

    const payerId = compactString(formData.get("payer_id"));
    const memberId = compactString(formData.get("member_id"));

    if (payerId || memberId) {
      if (!payerId || !memberId) {
        return failure("Primary payer and member ID are both required to save insurance.");
      }

      const { error: insuranceError } = await supabase.from("patient_insurances").insert({
        practice_id: context.practiceId,
        patient_id: patient.id,
        payer_id: payerId,
        payer_plan_id: compactString(formData.get("payer_plan_id")) || null,
        coverage_rank: 1,
        member_id: memberId,
        group_number: compactString(formData.get("group_number")) || null,
        subscriber_name:
          compactString(formData.get("subscriber_name")) || `${firstName} ${lastName}`,
        subscriber_relationship:
          compactString(formData.get("subscriber_relationship")) || "Self",
        effective_start: compactString(formData.get("effective_start")) || null,
        copay_amount: compactString(formData.get("copay_amount")) || null,
        deductible_amount: compactString(formData.get("deductible_amount")) || null,
        active: true,
      });

      if (insuranceError) {
        throw new Error(insuranceError.message);
      }
    }

    revalidatePath("/patients");
    revalidatePath("/dashboard");
    return success(`Patient ${firstName} ${lastName} created successfully.`);
  });
}

export async function updatePatientAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const patientId = compactString(formData.get("patient_id"));

    if (!patientId) {
      return failure("Patient ID is required.");
    }

    await ensureRecord("patients", patientId, context.practiceId);

    const firstName = compactString(formData.get("first_name"));
    const lastName = compactString(formData.get("last_name"));
    const dateOfBirth = compactString(formData.get("date_of_birth"));
    const email = compactString(formData.get("email"));

    if (!firstName || !lastName || !dateOfBirth) {
      return failure("First name, last name, and date of birth are required.");
    }

    const dob = parseDateString(dateOfBirth, "Date of birth");

    if (dob > new Date()) {
      return failure("Date of birth cannot be in the future.");
    }

    if (email && !isValidEmail(email)) {
      return failure("Email must be valid if provided.");
    }

    const { error: patientError } = await supabase
      .from("patients")
      .update({
        first_name: firstName,
        last_name: lastName,
        date_of_birth: dateOfBirth,
        sex: compactString(formData.get("sex")) || null,
        preferred_language: compactString(formData.get("preferred_language")) || null,
        email: email || null,
        phone: compactString(formData.get("phone")) || null,
        billing_status: compactString(formData.get("billing_status")) || "active",
      })
      .eq("id", patientId)
      .eq("practice_id", context.practiceId);

    if (patientError) {
      throw new Error(patientError.message);
    }

    const { error: contactError } = await supabase.from("patient_contacts").upsert(
      {
        practice_id: context.practiceId,
        patient_id: patientId,
        address_line_1: compactString(formData.get("address_line_1")) || null,
        city: compactString(formData.get("city")) || null,
        state: compactString(formData.get("state")) || null,
        postal_code: compactString(formData.get("postal_code")) || null,
        emergency_contact_name: compactString(formData.get("emergency_contact_name")) || null,
        emergency_contact_phone: compactString(formData.get("emergency_contact_phone")) || null,
        guarantor_name: compactString(formData.get("guarantor_name")) || null,
        guarantor_relationship: compactString(formData.get("guarantor_relationship")) || null,
      },
      { onConflict: "patient_id" },
    );

    if (contactError) {
      throw new Error(contactError.message);
    }

    const insuranceId = compactString(formData.get("insurance_id"));
    const payerId = compactString(formData.get("payer_id"));
    const payerPlanId = compactString(formData.get("payer_plan_id"));
    const memberId = compactString(formData.get("member_id"));
    const groupNumber = compactString(formData.get("group_number"));
    const subscriberName = compactString(formData.get("subscriber_name"));
    const subscriberRelationship = compactString(formData.get("subscriber_relationship"));
    const effectiveStart = compactString(formData.get("effective_start"));
    const effectiveEnd = compactString(formData.get("effective_end"));
    const copayAmount = compactString(formData.get("copay_amount"));
    const deductibleAmount = compactString(formData.get("deductible_amount"));
    const insuranceActive = compactString(formData.get("insurance_active"));

    const hasInsuranceInput = [
      payerId,
      payerPlanId,
      memberId,
      groupNumber,
      subscriberName,
      subscriberRelationship,
      effectiveStart,
      effectiveEnd,
      copayAmount,
      deductibleAmount,
      insuranceId,
    ].some(Boolean);

    if (hasInsuranceInput) {
      if (!payerId || !memberId) {
        return failure("Primary payer and member ID are required when updating insurance.");
      }

      const { error: insuranceError } = await supabase.from("patient_insurances").upsert(
        {
          id: insuranceId || undefined,
          practice_id: context.practiceId,
          patient_id: patientId,
          payer_id: payerId,
          payer_plan_id: payerPlanId || null,
          coverage_rank: 1,
          member_id: memberId,
          group_number: groupNumber || null,
          subscriber_name: subscriberName || `${firstName} ${lastName}`,
          subscriber_relationship: subscriberRelationship || "Self",
          effective_start: effectiveStart || null,
          effective_end: effectiveEnd || null,
          copay_amount: copayAmount || null,
          deductible_amount: deductibleAmount || null,
          active: insuranceActive ? insuranceActive === "true" : true,
        },
        insuranceId ? { onConflict: "id" } : undefined,
      );

      if (insuranceError) {
        throw new Error(insuranceError.message);
      }
    }

    revalidatePath("/patients");
    revalidatePath("/dashboard");
    return success(`Updated demographics for ${firstName} ${lastName}.`);
  });
}

export async function archivePatientAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const patientId = compactString(formData.get("patient_id"));

    if (!patientId) {
      return failure("Patient is required.");
    }

    const { data: patient, error: patientError } = await supabase
      .from("patients")
      .select("id, first_name, last_name")
      .eq("id", patientId)
      .eq("practice_id", context.practiceId)
      .single();

    if (patientError || !patient) {
      throw new Error(patientError?.message ?? "Patient not found.");
    }

    const { error } = await supabase
      .from("patients")
      .update({ billing_status: "inactive" })
      .eq("id", patient.id)
      .eq("practice_id", context.practiceId);

    if (error) {
      throw new Error(error.message);
    }

    revalidatePath("/patients");
    revalidatePath("/dashboard");
    return success(`Archived ${patient.first_name} ${patient.last_name}.`);
  });
}

export async function createAppointmentAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();

    const patientId = compactString(formData.get("patient_id"));
    const providerId = compactString(formData.get("provider_id"));
    const visitDate = compactString(formData.get("visit_date"));
    const visitTime = compactString(formData.get("visit_time"));
    const durationValue = compactString(formData.get("duration_minutes")) || "30";

    if (!patientId || !providerId || !visitDate || !visitTime) {
      return failure("Patient, provider, visit date, and visit time are required.");
    }

    await ensureRecord("patients", patientId, context.practiceId);
    await ensureRecord("providers", providerId, context.practiceId);

    const durationMinutes = parsePositiveInteger(durationValue, "Duration");
    const appointmentAt = new Date(`${visitDate}T${visitTime}:00`);

    if (Number.isNaN(appointmentAt.getTime())) {
      return failure("Visit date and time are invalid.");
    }

    const { data: appointment, error } = await supabase
      .from("appointments")
      .insert({
        practice_id: context.practiceId,
        patient_id: patientId,
        provider_id: providerId,
        appointment_at: appointmentAt.toISOString(),
        duration_minutes: durationMinutes,
        reason_for_visit: compactString(formData.get("reason_for_visit")) || null,
        location: compactString(formData.get("location")) || "Main Clinic",
        status: "scheduled",
        created_by: context.userId,
      })
      .select("id")
      .single();

    if (error || !appointment) {
      throw new Error(error?.message ?? "Failed to create appointment.");
    }

    const { error: eventError } = await supabase.from("appointment_status_events").insert({
      practice_id: context.practiceId,
      appointment_id: appointment.id,
      status: "scheduled",
      note: "Appointment created from scheduling workspace.",
      actor_user_id: context.userId,
    });

    if (eventError) {
      throw new Error(eventError.message);
    }

    revalidatePath("/appointments");
    revalidatePath("/dashboard");
    return success("Appointment scheduled successfully.");
  });
}

export async function updateAppointmentAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const appointmentId = compactString(formData.get("appointment_id"));
    const patientId = compactString(formData.get("patient_id"));
    const providerId = compactString(formData.get("provider_id"));
    const visitDate = compactString(formData.get("visit_date"));
    const visitTime = compactString(formData.get("visit_time"));
    const durationValue = compactString(formData.get("duration_minutes")) || "30";

    if (!appointmentId || !patientId || !providerId || !visitDate || !visitTime) {
      return failure("Appointment, patient, provider, visit date, and time are required.");
    }

    await ensureRecord("appointments", appointmentId, context.practiceId);
    await ensureRecord("patients", patientId, context.practiceId);
    await ensureRecord("providers", providerId, context.practiceId);

    const durationMinutes = parsePositiveInteger(durationValue, "Duration");
    const appointmentAt = new Date(`${visitDate}T${visitTime}:00`);

    if (Number.isNaN(appointmentAt.getTime())) {
      return failure("Visit date and time are invalid.");
    }

    const { error } = await supabase
      .from("appointments")
      .update({
        patient_id: patientId,
        provider_id: providerId,
        appointment_at: appointmentAt.toISOString(),
        duration_minutes: durationMinutes,
        reason_for_visit: compactString(formData.get("reason_for_visit")) || null,
        location: compactString(formData.get("location")) || "Main Clinic",
      })
      .eq("id", appointmentId)
      .eq("practice_id", context.practiceId);

    if (error) {
      throw new Error(error.message);
    }

    revalidatePath("/appointments");
    return success("Appointment details updated.");
  });
}

export async function updateAppointmentStatusAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const appointmentId = compactString(formData.get("appointment_id"));
    const status = compactString(formData.get("status"));
    const note = compactString(formData.get("note"));

    if (!appointmentId || !status) {
      return failure("Appointment and status are required.");
    }

    if (!APPOINTMENT_STATUSES.includes(status as (typeof APPOINTMENT_STATUSES)[number])) {
      return failure("Appointment status is invalid.");
    }

    await ensureRecord("appointments", appointmentId, context.practiceId);

    const { error } = await supabase
      .from("appointments")
      .update({ status })
      .eq("id", appointmentId)
      .eq("practice_id", context.practiceId);

    if (error) {
      throw new Error(error.message);
    }

    const { error: eventError } = await supabase.from("appointment_status_events").insert({
      practice_id: context.practiceId,
      appointment_id: appointmentId,
      status,
      note: note || `Appointment moved to ${status.replaceAll("_", " ")}.`,
      actor_user_id: context.userId,
    });

    if (eventError) {
      throw new Error(eventError.message);
    }

    revalidatePath("/appointments");
    revalidatePath("/dashboard");
    return success(`Appointment status updated to ${status.replaceAll("_", " ")}.`);
  });
}

export async function runEligibilityCheckAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const appointmentId = compactString(formData.get("appointment_id"));

    if (!appointmentId) {
      return failure("Appointment is required.");
    }

    const { data: appointment, error } = await supabase
      .from("appointments")
      .select(
        "id, patient_id, appointment_at, patients(first_name, last_name, patient_insurances(id, payer_id, payer_plan_id, member_id, coverage_rank, active, effective_start, effective_end, copay_amount, deductible_amount, payers(name), payer_plans(plan_name)))",
      )
      .eq("id", appointmentId)
      .eq("practice_id", context.practiceId)
      .single();

    if (error || !appointment) {
      throw new Error(error?.message ?? "Appointment not found.");
    }

    const patient = firstRelation<{
      first_name: string;
      last_name: string;
      patient_insurances?: Array<{
        id: string;
        payer_id: string | null;
        payer_plan_id: string | null;
        member_id: string | null;
        coverage_rank: number | null;
        active: boolean;
        effective_start: string | null;
        effective_end: string | null;
        copay_amount: number | null;
        deductible_amount: number | null;
        payers?: { name: string }[] | { name: string } | null;
        payer_plans?: { plan_name: string }[] | { plan_name: string } | null;
      }>;
    }>(appointment.patients);

    const insuranceOptions = [...(patient?.patient_insurances ?? [])].sort((left, right) => {
      const leftRank = left.coverage_rank ?? 999;
      const rightRank = right.coverage_rank ?? 999;

      return leftRank - rightRank;
    });
    const insurance = insuranceOptions[0];

    if (!insurance) {
      return failure("No insurance policy is linked to this patient.");
    }

    const appointmentDate = new Date(appointment.appointment_at);

    if (Number.isNaN(appointmentDate.getTime())) {
      return failure("Appointment date is invalid.");
    }

    const payerName = firstRelation<{ name: string }>(insurance.payers)?.name ?? "Unknown payer";
    const planName =
      firstRelation<{ plan_name: string }>(insurance.payer_plans)?.plan_name ?? "Standard plan";
    const warnings: string[] = [];
    let coverageStatus = "eligible";

    if (!insurance.active) {
      coverageStatus = "inactive";
      warnings.push("Insurance policy is marked inactive.");
    }

    if (!insurance.member_id) {
      coverageStatus = coverageStatus === "inactive" ? "inactive" : "review_required";
      warnings.push("Member ID is missing from the insurance record.");
    }

    if (insurance.effective_start) {
      const effectiveStart = new Date(insurance.effective_start);

      if (effectiveStart > appointmentDate) {
        coverageStatus = "inactive";
        warnings.push("Coverage effective date starts after the scheduled appointment.");
      }
    }

    if (insurance.effective_end) {
      const effectiveEnd = new Date(insurance.effective_end);

      if (effectiveEnd < appointmentDate) {
        coverageStatus = "inactive";
        warnings.push("Coverage ended before the scheduled appointment.");
      } else {
        const daysUntilEnd = Math.ceil(
          (effectiveEnd.getTime() - appointmentDate.getTime()) / (1000 * 60 * 60 * 24),
        );

        if (daysUntilEnd <= 30) {
          warnings.push("Coverage is approaching its end date within the next 30 days.");
        }
      }
    }

    const copayAmount = Number(insurance.copay_amount ?? 0);
    const deductibleRemaining = Number(insurance.deductible_amount ?? 0);

    if (deductibleRemaining >= 1500 && coverageStatus === "eligible") {
      coverageStatus = "eligible_with_warning";
      warnings.push("High remaining deductible may increase patient responsibility.");
    }

    const responsePayload = {
      patientName: patient ? `${patient.first_name} ${patient.last_name}` : "Patient",
      payerName,
      planName,
      memberId: insurance.member_id,
      appointmentDate: appointmentDate.toISOString(),
      verificationMethod: "internal_rules_engine",
      warnings,
      nextStep:
        coverageStatus === "inactive"
          ? "Update insurance before the visit or route to self-pay review."
          : coverageStatus === "review_required"
            ? "Front desk should confirm subscriber details before check-in."
            : coverageStatus === "eligible_with_warning"
              ? "Collect patient responsibility estimate at check-in."
              : "Coverage is suitable for the scheduled visit.",
      benefitsSummary: {
        copayAmount,
        deductibleRemaining,
      },
    };

    const { data: check, error: insertError } = await supabase
      .from("eligibility_checks")
      .insert({
        practice_id: context.practiceId,
        patient_id: appointment.patient_id,
        insurance_id: insurance.id,
        appointment_id: appointment.id,
        coverage_status: coverageStatus,
        copay_amount: copayAmount,
        deductible_remaining: deductibleRemaining,
        response_payload: responsePayload,
        checked_by: context.userId,
      })
      .select("id")
      .single();

    if (insertError || !check) {
      throw new Error(insertError?.message ?? "Failed to save eligibility check.");
    }

    const { error: eventError } = await supabase.from("appointment_status_events").insert({
      practice_id: context.practiceId,
      appointment_id: appointment.id,
      status: "scheduled",
      note: `Eligibility verified: ${coverageStatus.replaceAll("_", " ")} for ${payerName}.`,
      actor_user_id: context.userId,
    });

    if (eventError) {
      throw new Error(eventError.message);
    }

    await writeAuditLog(supabase, {
      practiceId: context.practiceId,
      actorUserId: context.userId,
      entityType: "eligibility_check",
      entityId: check.id,
      action: "run_eligibility_check",
      details: {
        appointmentId: appointment.id,
        patientId: appointment.patient_id,
        insuranceId: insurance.id,
        coverageStatus,
        payerName,
      },
    });

    revalidatePath("/appointments");
    revalidatePath("/dashboard");
    return success(`Eligibility check completed: ${coverageStatus.replaceAll("_", " ")}.`);
  });
}

export async function deleteAppointmentAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const appointmentId = compactString(formData.get("appointment_id"));

    if (!appointmentId) {
      return failure("Appointment is required.");
    }

    const [{ data: appointment, error: appointmentError }, { data: encounter, error: encounterError }] =
      await Promise.all([
        supabase
          .from("appointments")
          .select("id")
          .eq("id", appointmentId)
          .eq("practice_id", context.practiceId)
          .single(),
        supabase
          .from("encounters")
          .select("id")
          .eq("appointment_id", appointmentId)
          .eq("practice_id", context.practiceId)
          .maybeSingle(),
      ]);

    if (appointmentError || !appointment) {
      throw new Error(appointmentError?.message ?? "Appointment not found.");
    }

    if (encounterError) {
      throw new Error(encounterError.message);
    }

    if (encounter) {
      return failure("This appointment already has an encounter and cannot be deleted.");
    }

    const { error } = await supabase
      .from("appointments")
      .delete()
      .eq("id", appointment.id)
      .eq("practice_id", context.practiceId);

    if (error) {
      throw new Error(error.message);
    }

    revalidatePath("/appointments");
    revalidatePath("/dashboard");
    return success("Appointment deleted.");
  });
}

export async function createEncounterAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const appointmentId = compactString(formData.get("appointment_id"));

    if (!appointmentId) {
      return failure("Select an appointment to create an encounter.");
    }

    const { data: appointment, error: appointmentError } = await supabase
      .from("appointments")
      .select("id, patient_id, provider_id, appointment_at, reason_for_visit")
      .eq("id", appointmentId)
      .eq("practice_id", context.practiceId)
      .single();

    if (appointmentError || !appointment) {
      throw new Error(appointmentError?.message ?? "Appointment not found.");
    }

    const { data: existingEncounter, error: existingEncounterError } = await supabase
      .from("encounters")
      .select("id")
      .eq("practice_id", context.practiceId)
      .eq("appointment_id", appointmentId)
      .maybeSingle();

    if (existingEncounterError) {
      throw new Error(existingEncounterError.message);
    }

    if (existingEncounter) {
      return failure("An encounter already exists for this appointment.");
    }

    const encounterDate = new Date(appointment.appointment_at).toISOString().slice(0, 10);

    const { error } = await supabase.from("encounters").insert({
      practice_id: context.practiceId,
      appointment_id: appointment.id,
      patient_id: appointment.patient_id,
      provider_id: appointment.provider_id,
      encounter_number: buildReference("ENC"),
      status: "draft",
      encounter_date: encounterDate,
      encounter_note:
        compactString(formData.get("encounter_note")) || appointment.reason_for_visit || null,
      place_of_service: compactString(formData.get("place_of_service")) || "11",
    });

    if (error) {
      throw new Error(error.message);
    }

    const { error: updateError } = await supabase
      .from("appointments")
      .update({ status: "completed" })
      .eq("id", appointment.id)
      .eq("practice_id", context.practiceId);

    if (updateError) {
      throw new Error(updateError.message);
    }

    const { error: eventError } = await supabase.from("appointment_status_events").insert({
      practice_id: context.practiceId,
      appointment_id: appointment.id,
      status: "completed",
      note: "Encounter created from the completed visit.",
      actor_user_id: context.userId,
    });

    if (eventError) {
      throw new Error(eventError.message);
    }

    revalidatePath("/appointments");
    revalidatePath("/encounters");
    revalidatePath("/dashboard");
    return success("Encounter created and appointment moved to completed.");
  });
}

export async function updateEncounterAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const encounterId = compactString(formData.get("encounter_id"));
    const status = compactString(formData.get("status"));
    const encounterDate = compactString(formData.get("encounter_date"));

    if (!encounterId || !status || !encounterDate) {
      return failure("Encounter, status, and encounter date are required.");
    }

    if (!ENCOUNTER_STATUSES.includes(status as (typeof ENCOUNTER_STATUSES)[number])) {
      return failure("Encounter status is invalid.");
    }

    await ensureRecord("encounters", encounterId, context.practiceId);
    parseDateString(encounterDate, "Encounter date");

    const { error } = await supabase
      .from("encounters")
      .update({
        status,
        encounter_date: encounterDate,
        encounter_note: compactString(formData.get("encounter_note")) || null,
        place_of_service: compactString(formData.get("place_of_service")) || null,
      })
      .eq("id", encounterId)
      .eq("practice_id", context.practiceId);

    if (error) {
      throw new Error(error.message);
    }

    revalidatePath("/encounters");
    revalidatePath("/dashboard");
    return success(`Encounter moved to ${status.replaceAll("_", " ")}.`);
  });
}

export async function addEncounterDiagnosisAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const encounterId = compactString(formData.get("encounter_id"));
    const diagnosisCodeId = compactString(formData.get("diagnosis_code_id"));
    const diagnosisOrderValue = compactString(formData.get("diagnosis_order")) || "1";
    const isPrimary = compactString(formData.get("is_primary")) === "true";

    if (!encounterId || !diagnosisCodeId) {
      return failure("Encounter and diagnosis code are required.");
    }

    await ensureRecord("encounters", encounterId, context.practiceId);

    const { data: diagnosisCode, error: diagnosisError } = await supabase
      .from("diagnosis_codes")
      .select("id")
      .eq("id", diagnosisCodeId)
      .eq("active", true)
      .maybeSingle();

    if (diagnosisError) {
      throw new Error(diagnosisError.message);
    }

    if (!diagnosisCode) {
      return failure("Diagnosis code is invalid.");
    }

    const diagnosisOrder = parsePositiveInteger(diagnosisOrderValue, "Diagnosis order");

    if (isPrimary) {
      const { error: primaryError } = await supabase
        .from("encounter_diagnoses")
        .update({ is_primary: false })
        .eq("encounter_id", encounterId)
        .eq("practice_id", context.practiceId);

      if (primaryError) {
        throw new Error(primaryError.message);
      }
    }

    const { error } = await supabase.from("encounter_diagnoses").insert({
      practice_id: context.practiceId,
      encounter_id: encounterId,
      diagnosis_code_id: diagnosisCodeId,
      diagnosis_order: diagnosisOrder,
      is_primary: isPrimary,
    });

    if (error) {
      throw new Error(error.message);
    }

    revalidatePath("/encounters");
    return success("Diagnosis added to encounter.");
  });
}

export async function addEncounterProcedureAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const encounterId = compactString(formData.get("encounter_id"));
    const procedureCodeId = compactString(formData.get("procedure_code_id"));
    const unitsValue = compactString(formData.get("units")) || "1";
    const chargeValue = compactString(formData.get("charge_amount")) || "0";
    const modifierInput = compactString(formData.get("modifier_codes"));
    const diagnosisPointerInput = compactString(formData.get("diagnosis_pointers"));

    if (!encounterId || !procedureCodeId) {
      return failure("Encounter and procedure code are required.");
    }

    await ensureRecord("encounters", encounterId, context.practiceId);

    const { data: procedureCode, error: procedureError } = await supabase
      .from("procedure_codes")
      .select("id")
      .eq("id", procedureCodeId)
      .eq("active", true)
      .maybeSingle();

    if (procedureError) {
      throw new Error(procedureError.message);
    }

    if (!procedureCode) {
      return failure("Procedure code is invalid.");
    }

    const units = parsePositiveInteger(unitsValue, "Units");
    const chargeAmount = parseAmount(chargeValue, "Charge amount");
    const modifierCodes = modifierInput
      ? modifierInput
          .split(",")
          .map((value) => value.trim().toUpperCase())
          .filter(Boolean)
      : [];
    const diagnosisPointers = diagnosisPointerInput
      ? diagnosisPointerInput
          .split(",")
          .map((value) => Number(value.trim()))
          .filter((value) => Number.isInteger(value) && value > 0)
      : [];

    if (diagnosisPointerInput && diagnosisPointers.length === 0) {
      return failure("Diagnosis pointers must be comma-separated positive numbers.");
    }

    const { error } = await supabase.from("encounter_procedures").insert({
      practice_id: context.practiceId,
      encounter_id: encounterId,
      procedure_code_id: procedureCodeId,
      modifier_codes: modifierCodes,
      units,
      charge_amount: chargeAmount,
      diagnosis_pointers: diagnosisPointers,
    });

    if (error) {
      throw new Error(error.message);
    }

    revalidatePath("/encounters");
    return success("Procedure added to encounter.");
  });
}

export async function runCodingSuggestionsAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const encounterId = compactString(formData.get("encounter_id"));

    if (!encounterId) {
      return failure("Encounter is required.");
    }

    const startedAt = Date.now();

    const { data: encounter, error: encounterError } = await supabase
      .from("encounters")
      .select(
        "id, encounter_number, status, encounter_note, place_of_service, patients(first_name, last_name), providers(first_name, last_name), encounter_diagnoses(is_primary, diagnosis_order, diagnosis_codes(code, short_description)), encounter_procedures(units, modifier_codes, diagnosis_pointers, procedure_codes(code, code_system, short_description))",
      )
      .eq("practice_id", context.practiceId)
      .eq("id", encounterId)
      .single();

    if (encounterError || !encounter) {
      throw new Error(encounterError?.message ?? "Encounter not found.");
    }

    const [{ data: diagnosisCatalog }, { data: procedureCatalog }, { data: promptVersion }] =
      await Promise.all([
        supabase
          .from("diagnosis_codes")
          .select("id, code, short_description")
          .eq("active", true)
          .order("code")
          .limit(25),
        supabase
          .from("procedure_codes")
          .select("id, code, code_system, short_description")
          .eq("active", true)
          .order("code")
          .limit(25),
        supabase
          .from("ai_prompt_versions")
          .select("id, version_name, prompt_template")
          .eq("feature_type", "coding_suggestion")
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

    const patient = firstRelation<{ first_name: string; last_name: string }>(encounter.patients);
    const provider = firstRelation<{ first_name: string; last_name: string }>(encounter.providers);

    const { data: aiRun, error: aiRunError } = await supabase
      .from("ai_runs")
      .insert({
        practice_id: context.practiceId,
        feature_type: "coding_suggestion",
        status: "queued",
        source_entity_type: "encounter",
        source_entity_id: encounter.id,
        prompt_version_id: promptVersion?.id ?? null,
        model_name: process.env.OPENAI_API_KEY ? process.env.OPENAI_CODING_MODEL || "gpt-4o-mini" : "heuristic-fallback",
        input_payload: {
          encounter_id: encounter.id,
          encounter_number: encounter.encounter_number,
        },
      })
      .select("id")
      .single();

    if (aiRunError || !aiRun) {
      throw new Error(aiRunError?.message ?? "Failed to initialize AI run.");
    }

    try {
      const suggestionResponse = await generateCodingSuggestions(
        {
          encounterId: encounter.id,
          encounterNumber: encounter.encounter_number,
          encounterStatus: encounter.status,
          patientName: patient ? `${patient.first_name} ${patient.last_name}` : null,
          providerName: provider ? `${provider.first_name} ${provider.last_name}` : null,
          encounterNote: encounter.encounter_note ?? null,
          placeOfService: encounter.place_of_service ?? null,
          currentDiagnoses: (encounter.encounter_diagnoses ?? []).map((diagnosis) => ({
            code: firstRelation<{ code: string; short_description: string }>(diagnosis.diagnosis_codes)?.code ?? "UNKNOWN",
            description:
              firstRelation<{ code: string; short_description: string }>(diagnosis.diagnosis_codes)
                ?.short_description ?? "Diagnosis",
            isPrimary: diagnosis.is_primary,
            diagnosisOrder: diagnosis.diagnosis_order,
          })),
          currentProcedures: (encounter.encounter_procedures ?? []).map((procedure) => ({
            code:
              firstRelation<{ code: string; code_system: string; short_description: string }>(
                procedure.procedure_codes,
              )?.code ?? "UNKNOWN",
            description:
              firstRelation<{ code: string; code_system: string; short_description: string }>(
                procedure.procedure_codes,
              )?.short_description ?? "Procedure",
            codeSystem:
              firstRelation<{ code: string; code_system: string; short_description: string }>(
                procedure.procedure_codes,
              )?.code_system ?? "PROC",
            modifierCodes: procedure.modifier_codes ?? [],
            units: procedure.units ?? 1,
            diagnosisPointers: procedure.diagnosis_pointers ?? [],
          })),
          diagnosisCatalog: (diagnosisCatalog ?? []).map((item) => ({
            code: item.code,
            description: item.short_description,
          })),
          procedureCatalog: (procedureCatalog ?? []).map((item) => ({
            code: item.code,
            description: item.short_description,
            codeSystem: item.code_system,
          })),
        },
        promptVersion?.prompt_template ?? null,
      );

      const suggestion = suggestionResponse.suggestion;

      const { error: aiRunUpdateError } = await supabase
        .from("ai_runs")
        .update({
          status: "completed",
          model_name: suggestionResponse.modelName,
          latency_ms: Date.now() - startedAt,
          output_payload: suggestion,
          token_usage: suggestionResponse.tokenUsage,
        })
        .eq("id", aiRun.id)
        .eq("practice_id", context.practiceId);

      if (aiRunUpdateError) {
        throw new Error(aiRunUpdateError.message);
      }

      const { error: suggestionError } = await supabase.from("ai_coding_suggestions").insert({
        practice_id: context.practiceId,
        encounter_id: encounter.id,
        ai_run_id: aiRun.id,
        suggested_diagnosis_codes: suggestion.suggested_diagnosis_codes,
        suggested_procedure_codes: suggestion.suggested_procedure_codes,
        modifier_suggestions: suggestion.modifier_suggestions,
        rationale: suggestion.rationale,
        confidence: suggestion.confidence,
      });

      if (suggestionError) {
        throw new Error(suggestionError.message);
      }

      revalidatePath("/encounters");
      return success("AI coding suggestions generated.");
    } catch (error) {
      await supabase
        .from("ai_runs")
        .update({
          status: "failed",
          latency_ms: Date.now() - startedAt,
          output_payload: {
            error: error instanceof Error ? error.message : "Coding suggestion failed.",
          },
        })
        .eq("id", aiRun.id)
        .eq("practice_id", context.practiceId);

      throw error;
    }
  });
}

export async function createClaimAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const encounterId = compactString(formData.get("encounter_id"));

    if (!encounterId) {
      return failure("Encounter is required.");
    }

    const { data: encounter, error: encounterError } = await supabase
      .from("encounters")
      .select("id, patient_id, provider_id, encounter_number, encounter_date, encounter_note, place_of_service, status")
      .eq("id", encounterId)
      .eq("practice_id", context.practiceId)
      .single();

    if (encounterError || !encounter) {
      throw new Error(encounterError?.message ?? "Encounter not found.");
    }

    const { data: existingClaim, error: existingClaimError } = await supabase
      .from("claims")
      .select("id")
      .eq("encounter_id", encounterId)
      .eq("practice_id", context.practiceId)
      .maybeSingle();

    if (existingClaimError) {
      throw new Error(existingClaimError.message);
    }

    if (existingClaim) {
      return failure("A claim already exists for this encounter.");
    }

    const [
      { data: diagnoses, error: diagnosisError },
      { data: procedures, error: procedureError },
      { data: insurance, error: insuranceError },
    ] = await Promise.all([
      supabase
        .from("encounter_diagnoses")
        .select("id, diagnosis_order, is_primary")
        .eq("encounter_id", encounterId)
        .eq("practice_id", context.practiceId)
        .order("diagnosis_order", { ascending: true }),
      supabase
        .from("encounter_procedures")
        .select("id, units, charge_amount, modifier_codes, diagnosis_pointers, procedure_codes(code)")
        .eq("encounter_id", encounterId)
        .eq("practice_id", context.practiceId)
        .order("created_at", { ascending: true }),
      supabase
        .from("patient_insurances")
        .select("id, payer_id, member_id, copay_amount, deductible_amount, effective_start, effective_end")
        .eq("patient_id", encounter.patient_id)
        .eq("practice_id", context.practiceId)
        .eq("active", true)
        .order("coverage_rank", { ascending: true })
        .limit(1)
        .maybeSingle(),
    ]);

    if (diagnosisError) {
      throw new Error(diagnosisError.message);
    }

    if (procedureError) {
      throw new Error(procedureError.message);
    }

    if (insuranceError) {
      throw new Error(insuranceError.message);
    }

    if (!diagnoses?.length) {
      return failure("Add at least one diagnosis before generating a claim.");
    }

    if (!procedures?.length) {
      return failure("Add at least one procedure before generating a claim.");
    }

    if (!insurance) {
      return failure("An active insurance policy is required before creating a claim.");
    }

    const totalChargeAmount = roundAmount(
      procedures.reduce((total, procedure) => total + Number(procedure.charge_amount ?? 0), 0),
    );
    const patientResponsibilityAmount = roundAmount(Number(insurance.copay_amount ?? 0));
    const totalAllowedAmount = roundAmount(totalChargeAmount * 0.78);
    const expectedPaymentAmount = roundAmount(
      Math.max(totalAllowedAmount - patientResponsibilityAmount, 0),
    );

    const editRows: {
      practice_id: string;
      severity: string;
      edit_code: string;
      message: string;
      resolution_hint: string;
    }[] = [];

    if (!encounter.place_of_service) {
      editRows.push({
        practice_id: context.practiceId,
        severity: "high",
        edit_code: "POS_MISSING",
        message: "Place of service is missing on the encounter.",
        resolution_hint: "Add a valid place of service before submission.",
      });
    }

    if (!encounter.encounter_note || encounter.encounter_note.trim().length < 20) {
      editRows.push({
        practice_id: context.practiceId,
        severity: "warning",
        edit_code: "NOTE_THIN",
        message: "Encounter note is thin for a clean-claim submission.",
        resolution_hint: "Add a stronger summary before sending the claim.",
      });
    }

    if (!diagnoses.some((diagnosis) => diagnosis.is_primary)) {
      editRows.push({
        practice_id: context.practiceId,
        severity: "high",
        edit_code: "PRIMARY_DX_MISSING",
        message: "No primary diagnosis has been marked on the encounter.",
        resolution_hint: "Mark one diagnosis as primary to support claim pointers.",
      });
    }

    if (procedures.some((procedure) => (procedure.diagnosis_pointers ?? []).length === 0)) {
      editRows.push({
        practice_id: context.practiceId,
        severity: "high",
        edit_code: "DX_POINTER_MISSING",
        message: "One or more procedures are missing diagnosis pointers.",
        resolution_hint: "Add diagnosis pointers to all encounter procedures.",
      });
    }

    const claimStatus = editRows.some((row) => row.severity === "high")
      ? "ready_for_review"
      : "ready_to_submit";

    const { data: claim, error: claimError } = await supabase
      .from("claims")
      .insert({
        practice_id: context.practiceId,
        encounter_id: encounter.id,
        patient_id: encounter.patient_id,
        provider_id: encounter.provider_id,
        payer_id: insurance.payer_id,
        insurance_id: insurance.id,
        claim_number: buildReference("CLM"),
        status: claimStatus,
        total_charge_amount: totalChargeAmount,
        total_allowed_amount: totalAllowedAmount,
        patient_responsibility_amount: patientResponsibilityAmount,
        expected_payment_amount: expectedPaymentAmount,
        submission_payload: {
          simulation: "claim-generated",
          encounter_number: encounter.encounter_number,
          diagnosis_count: diagnoses.length,
          line_count: procedures.length,
        },
      })
      .select("id, claim_number")
      .single();

    if (claimError || !claim) {
      throw new Error(claimError?.message ?? "Failed to create claim.");
    }

    const claimLines = procedures.map((procedure, index) => {
      const procedureCodeRelation = procedure.procedure_codes as
        | { code?: string }
        | { code?: string }[]
        | null
        | undefined;

      return {
        practice_id: context.practiceId,
        claim_id: claim.id,
        encounter_procedure_id: procedure.id,
        line_number: index + 1,
        procedure_code: Array.isArray(procedureCodeRelation)
          ? procedureCodeRelation[0]?.code ?? "UNKNOWN"
          : procedureCodeRelation?.code ?? "UNKNOWN",
        modifier_codes: procedure.modifier_codes ?? [],
        units: procedure.units ?? 1,
        charge_amount: procedure.charge_amount ?? 0,
        allowed_amount: roundAmount(Number(procedure.charge_amount ?? 0) * 0.78),
        diagnosis_pointers: procedure.diagnosis_pointers ?? [],
      };
    });

    const { error: linesError } = await supabase.from("claim_lines").insert(claimLines);

    if (linesError) {
      throw new Error(linesError.message);
    }

    if (editRows.length > 0) {
      const { error: editsError } = await supabase.from("claim_edits").insert(
        editRows.map((row) => ({
          ...row,
          claim_id: claim.id,
        })),
      );

      if (editsError) {
        throw new Error(editsError.message);
      }
    }

    const { error: eventError } = await supabase.from("claim_status_events").insert({
      practice_id: context.practiceId,
      claim_id: claim.id,
      status: claimStatus,
      note:
        claimStatus === "ready_to_submit"
          ? "Claim generated from encounter and ready for submission."
          : "Claim generated with review issues that must be cleared before submission.",
      actor_user_id: context.userId,
    });

    if (eventError) {
      throw new Error(eventError.message);
    }

    const { error: encounterUpdateError } = await supabase
      .from("encounters")
      .update({ status: claimStatus === "ready_to_submit" ? "ready_for_claim" : "ready_for_coding" })
      .eq("id", encounter.id)
      .eq("practice_id", context.practiceId);

    if (encounterUpdateError) {
      throw new Error(encounterUpdateError.message);
    }

    revalidatePath("/claims");
    revalidatePath("/encounters");
    revalidatePath("/dashboard");
    return success(`Claim ${claim.claim_number} created successfully.`);
  });
}

export async function submitClaimAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const claimId = compactString(formData.get("claim_id"));

    if (!claimId) {
      return failure("Claim is required.");
    }

    const { data: claim, error: claimError } = await supabase
      .from("claims")
      .select("id, encounter_id, claim_number, status, submission_payload")
      .eq("id", claimId)
      .eq("practice_id", context.practiceId)
      .single();

    if (claimError || !claim) {
      throw new Error(claimError?.message ?? "Claim not found.");
    }

    if (claim.status !== "ready_to_submit") {
      return failure("Only claims marked ready to submit can be sent.");
    }

    const batchNumber = buildReference("BATCH");

    const { data: batch, error: batchError } = await supabase
      .from("clearinghouse_batches")
      .insert({
        practice_id: context.practiceId,
        batch_number: batchNumber,
        submitted_at: new Date().toISOString(),
        batch_status: "submitted",
        created_by: context.userId,
      })
      .select("id")
      .single();

    if (batchError || !batch) {
      throw new Error(batchError?.message ?? "Failed to create clearinghouse batch.");
    }

    const submittedAt = new Date().toISOString();

    const { error: updateError } = await supabase
      .from("claims")
      .update({
        status: "submitted",
        submitted_at: submittedAt,
        clearinghouse_batch_id: batch.id,
        submission_payload: {
          ...(claim.submission_payload ?? {}),
          batch_number: batchNumber,
          submitted_at: submittedAt,
        },
      })
      .eq("id", claim.id)
      .eq("practice_id", context.practiceId);

    if (updateError) {
      throw new Error(updateError.message);
    }

    const { error: statusEventError } = await supabase.from("claim_status_events").insert({
      practice_id: context.practiceId,
      claim_id: claim.id,
      status: "submitted",
      note: `Claim submitted in batch ${batchNumber}.`,
      actor_user_id: context.userId,
    });

    if (statusEventError) {
      throw new Error(statusEventError.message);
    }

    const { error: clearinghouseEventError } = await supabase.from("clearinghouse_events").insert({
      practice_id: context.practiceId,
      claim_id: claim.id,
      batch_id: batch.id,
      event_type: "submitted",
      message: "Claim sent to simulated clearinghouse.",
      payload: {
        batch_number: batchNumber,
      },
    });

    if (clearinghouseEventError) {
      throw new Error(clearinghouseEventError.message);
    }

    const { error: encounterError } = await supabase
      .from("encounters")
      .update({ status: "billed" })
      .eq("id", claim.encounter_id)
      .eq("practice_id", context.practiceId);

    if (encounterError) {
      throw new Error(encounterError.message);
    }

    revalidatePath("/claims");
    revalidatePath("/encounters");
    revalidatePath("/dashboard");
    return success(`Claim ${claim.claim_number} submitted successfully.`);
  });
}

export async function updateClaimStatusAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const claimId = compactString(formData.get("claim_id"));
    const status = compactString(formData.get("status"));
    const note = compactString(formData.get("note"));

    if (!claimId || !status) {
      return failure("Claim and status are required.");
    }

    if (!CLAIM_STATUSES.includes(status as (typeof CLAIM_STATUSES)[number])) {
      return failure("Claim status is invalid.");
    }

    const { data: claim, error: claimError } = await supabase
      .from("claims")
      .select("id, claim_number, encounter_id")
      .eq("id", claimId)
      .eq("practice_id", context.practiceId)
      .single();

    if (claimError || !claim) {
      throw new Error(claimError?.message ?? "Claim not found.");
    }

    const { error: updateError } = await supabase
      .from("claims")
      .update({ status })
      .eq("id", claim.id)
      .eq("practice_id", context.practiceId);

    if (updateError) {
      throw new Error(updateError.message);
    }

    const { error: eventError } = await supabase.from("claim_status_events").insert({
      practice_id: context.practiceId,
      claim_id: claim.id,
      status,
      note: note || `Claim moved to ${status.replaceAll("_", " ")}.`,
      actor_user_id: context.userId,
    });

    if (eventError) {
      throw new Error(eventError.message);
    }

    if (status === "accepted" || status === "in_process" || status === "paid") {
      const { error: encounterError } = await supabase
        .from("encounters")
        .update({ status: status === "paid" ? "closed" : "billed" })
        .eq("id", claim.encounter_id)
        .eq("practice_id", context.practiceId);

      if (encounterError) {
        throw new Error(encounterError.message);
      }
    }

    revalidatePath("/claims");
    revalidatePath("/dashboard");
    return success(`Claim ${claim.claim_number} updated to ${status.replaceAll("_", " ")}.`);
  });
}

export async function createDenialAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const claimId = compactString(formData.get("claim_id"));
    const denialCode = compactString(formData.get("denial_code"));
    const denialReason = compactString(formData.get("denial_reason"));
    const severity = compactString(formData.get("severity")) || "high";
    const dueDate = compactString(formData.get("due_date")) || null;

    if (!claimId || !denialCode || !denialReason) {
      return failure("Claim, denial code, and denial reason are required.");
    }

    const { data: claim, error: claimError } = await supabase
      .from("claims")
      .select("id, claim_number")
      .eq("id", claimId)
      .eq("practice_id", context.practiceId)
      .single();

    if (claimError || !claim) {
      throw new Error(claimError?.message ?? "Claim not found.");
    }

    const { data: denial, error: denialError } = await supabase
      .from("denials")
      .insert({
        practice_id: context.practiceId,
        claim_id: claim.id,
        status: "new",
        denial_code: denialCode,
        denial_category: compactString(formData.get("denial_category")) || null,
        denial_reason: denialReason,
        severity,
        owner_user_id: compactString(formData.get("owner_user_id")) || null,
        due_date: dueDate,
        appeal_deadline: compactString(formData.get("appeal_deadline")) || null,
      })
      .select("id")
      .single();

    if (denialError || !denial) {
      throw new Error(denialError?.message ?? "Failed to create denial.");
    }

    const { error: claimUpdateError } = await supabase
      .from("claims")
      .update({ status: "denied" })
      .eq("id", claim.id)
      .eq("practice_id", context.practiceId);

    if (claimUpdateError) {
      throw new Error(claimUpdateError.message);
    }

    const { error: claimEventError } = await supabase.from("claim_status_events").insert({
      practice_id: context.practiceId,
      claim_id: claim.id,
      status: "denied",
      note: `Denial ${denialCode} opened for review.`,
      actor_user_id: context.userId,
    });

    if (claimEventError) {
      throw new Error(claimEventError.message);
    }

    const { error: denialActionError } = await supabase.from("denial_actions").insert({
      practice_id: context.practiceId,
      denial_id: denial.id,
      action_type: "created",
      action_note: denialReason,
      actor_user_id: context.userId,
    });

    if (denialActionError) {
      throw new Error(denialActionError.message);
    }

    revalidatePath("/claims");
    revalidatePath("/denials");
    revalidatePath("/dashboard");
    return success(`Denial ${denialCode} created for claim ${claim.claim_number}.`);
  });
}

export async function updateDenialAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const denialId = compactString(formData.get("denial_id"));
    const status = compactString(formData.get("status"));
    const ownerUserId = compactString(formData.get("owner_user_id"));
    const note = compactString(formData.get("note"));

    if (!denialId || !status) {
      return failure("Denial and status are required.");
    }

    if (!DENIAL_STATUSES.includes(status as (typeof DENIAL_STATUSES)[number])) {
      return failure("Denial status is invalid.");
    }

    const { data: denial, error: denialError } = await supabase
      .from("denials")
      .select("id, claim_id, denial_code")
      .eq("id", denialId)
      .eq("practice_id", context.practiceId)
      .single();

    if (denialError || !denial) {
      throw new Error(denialError?.message ?? "Denial not found.");
    }

    const { error: updateError } = await supabase
      .from("denials")
      .update({
        status,
        owner_user_id: ownerUserId || null,
        severity: compactString(formData.get("severity")) || "high",
        due_date: compactString(formData.get("due_date")) || null,
        appeal_deadline: compactString(formData.get("appeal_deadline")) || null,
      })
      .eq("id", denial.id)
      .eq("practice_id", context.practiceId);

    if (updateError) {
      throw new Error(updateError.message);
    }

    const { error: actionError } = await supabase.from("denial_actions").insert({
      practice_id: context.practiceId,
      denial_id: denial.id,
      action_type: status,
      action_note: note || `Denial moved to ${status.replaceAll("_", " ")}.`,
      actor_user_id: context.userId,
    });

    if (actionError) {
      throw new Error(actionError.message);
    }

    if (status === "resubmitted" || status === "resolved") {
      const claimStatus = status === "resubmitted" ? "submitted" : "in_process";
      const { error: claimUpdateError } = await supabase
        .from("claims")
        .update({ status: claimStatus })
        .eq("id", denial.claim_id)
        .eq("practice_id", context.practiceId);

      if (claimUpdateError) {
        throw new Error(claimUpdateError.message);
      }

      const { error: claimEventError } = await supabase.from("claim_status_events").insert({
        practice_id: context.practiceId,
        claim_id: denial.claim_id,
        status: claimStatus,
        note:
          status === "resubmitted"
            ? `Claim resubmitted after denial ${denial.denial_code}.`
            : `Claim moved back in process after resolving denial ${denial.denial_code}.`,
        actor_user_id: context.userId,
      });

      if (claimEventError) {
        throw new Error(claimEventError.message);
      }
    }

    revalidatePath("/denials");
    revalidatePath("/claims");
    revalidatePath("/dashboard");
    return success(`Denial updated to ${status.replaceAll("_", " ")}.`);
  });
}

export async function postPaymentAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const claimId = compactString(formData.get("claim_id"));
    const source = compactString(formData.get("source"));
    const paymentMethod = compactString(formData.get("payment_method"));
    const amountValue = compactString(formData.get("amount"));
    const referenceNumber = compactString(formData.get("reference_number"));
    const receivedDate = compactString(formData.get("received_date"));

    if (!claimId || !source || !paymentMethod || !amountValue) {
      return failure("Claim, payment source, payment method, and amount are required.");
    }

    if (!["payer", "patient"].includes(source)) {
      return failure("Payment source is invalid.");
    }

    if (!["cash", "card_manual", "ach_manual", "check", "adjustment_only"].includes(paymentMethod)) {
      return failure("Payment method is invalid.");
    }

    const amount = parseAmount(amountValue, "Amount");

    if (amount <= 0) {
      return failure("Amount must be greater than 0.");
    }

    const { data: claim, error: claimError } = await supabase
      .from("claims")
      .select("id, claim_number, patient_id, payer_id")
      .eq("id", claimId)
      .eq("practice_id", context.practiceId)
      .single();

    if (claimError || !claim) {
      throw new Error(claimError?.message ?? "Claim not found.");
    }

    const receivedAt = receivedDate
      ? new Date(`${receivedDate}T12:00:00.000Z`).toISOString()
      : new Date().toISOString();

    let eraId: string | null = null;

    if (source === "payer") {
      const remittanceNumber = referenceNumber || buildReference("ERA");
      const { data: era, error: eraError } = await supabase
        .from("eras")
        .insert({
          practice_id: context.practiceId,
          payer_id: claim.payer_id,
          remittance_number: remittanceNumber,
          payment_date: receivedAt.slice(0, 10),
          total_payment_amount: amount,
        })
        .select("id")
        .single();

      if (eraError || !era) {
        throw new Error(eraError?.message ?? "Failed to create remittance.");
      }

      eraId = era.id;
    }

    const { data: payment, error: paymentError } = await supabase
      .from("payments")
      .insert({
        practice_id: context.practiceId,
        patient_id: claim.patient_id,
        claim_id: claim.id,
        era_id: eraId,
        source,
        payment_method: paymentMethod,
        amount,
        reference_number: referenceNumber || null,
        received_at: receivedAt,
        posted_by: context.userId,
      })
      .select("id")
      .single();

    if (paymentError || !payment) {
      throw new Error(paymentError?.message ?? "Failed to post payment.");
    }

    const { error: allocationError } = await supabase.from("payment_allocations").insert({
      practice_id: context.practiceId,
      payment_id: payment.id,
      claim_id: claim.id,
      allocated_amount: amount,
    });

    if (allocationError) {
      throw new Error(allocationError.message);
    }

    if (eraId) {
      const { error: eraLineError } = await supabase.from("era_lines").insert({
        practice_id: context.practiceId,
        era_id: eraId,
        claim_id: claim.id,
        paid_amount: amount,
        adjustment_amount: 0,
      });

      if (eraLineError) {
        throw new Error(eraLineError.message);
      }
    }

    await recalculatePatientLedger(supabase, context.practiceId, claim.patient_id);
    await recalculateClaimPaymentState(supabase, context.practiceId, claim.id, context.userId);

    revalidatePath("/payments");
    revalidatePath("/claims");
    revalidatePath("/dashboard");
    return success(`Payment posted for claim ${claim.claim_number}.`);
  });
}

export async function generateStatementAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const patientId = compactString(formData.get("patient_id"));

    if (!patientId) {
      return failure("Patient is required.");
    }

    const [{ data: ledger, error: ledgerError }, { data: claims, error: claimsError }] = await Promise.all([
      supabase
        .from("patient_ledgers")
        .select("patient_balance_amount")
        .eq("practice_id", context.practiceId)
        .eq("patient_id", patientId)
        .maybeSingle(),
      supabase
        .from("claims")
        .select("id, claim_number, patient_responsibility_amount")
        .eq("practice_id", context.practiceId)
        .eq("patient_id", patientId),
    ]);

    if (ledgerError) {
      throw new Error(ledgerError.message);
    }

    if (claimsError) {
      throw new Error(claimsError.message);
    }

    const patientBalance = Number(ledger?.patient_balance_amount ?? 0);

    if (patientBalance <= 0) {
      return failure("This patient does not have an outstanding patient balance.");
    }

    const { data: statement, error: statementError } = await supabase
      .from("statements")
      .insert({
        practice_id: context.practiceId,
        patient_id: patientId,
        statement_number: buildReference("STM"),
        status: "issued",
        statement_date: new Date().toISOString().slice(0, 10),
        due_date: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        total_amount: patientBalance,
        delivery_method: "portal",
      })
      .select("id, statement_number")
      .single();

    if (statementError || !statement) {
      throw new Error(statementError?.message ?? "Failed to generate statement.");
    }

    const statementLines = (claims ?? []).map((claim) => ({
      practice_id: context.practiceId,
      statement_id: statement.id,
      claim_id: claim.id,
      description: `Balance on ${claim.claim_number}`,
      amount: Number(claim.patient_responsibility_amount ?? 0),
    }));

    if (statementLines.length > 0) {
      const { error: linesError } = await supabase.from("statement_lines").insert(statementLines);

      if (linesError) {
        throw new Error(linesError.message);
      }
    }

    const { error: ledgerUpdateError } = await supabase
      .from("patient_ledgers")
      .update({ last_statement_at: new Date().toISOString() })
      .eq("patient_id", patientId)
      .eq("practice_id", context.practiceId);

    if (ledgerUpdateError) {
      throw new Error(ledgerUpdateError.message);
    }

    revalidatePath("/payments");
    return success(`Statement ${statement.statement_number} generated.`);
  });
}

export async function createPaymentPlanAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const patientId = compactString(formData.get("patient_id"));
    const statementId = compactString(formData.get("statement_id"));
    const monthlyAmountValue = compactString(formData.get("monthly_amount"));
    const termMonthsValue = compactString(formData.get("term_months"));

    if (!patientId || !monthlyAmountValue || !termMonthsValue) {
      return failure("Patient, monthly amount, and term months are required.");
    }

    const monthlyAmount = parseAmount(monthlyAmountValue, "Monthly amount");
    const termMonths = parsePositiveInteger(termMonthsValue, "Term months");

    if (monthlyAmount <= 0) {
      return failure("Monthly amount must be greater than 0.");
    }

    const { data: ledger, error: ledgerError } = await supabase
      .from("patient_ledgers")
      .select("patient_balance_amount")
      .eq("practice_id", context.practiceId)
      .eq("patient_id", patientId)
      .maybeSingle();

    if (ledgerError) {
      throw new Error(ledgerError.message);
    }

    const totalAmount = Number(ledger?.patient_balance_amount ?? 0);

    if (totalAmount <= 0) {
      return failure("This patient does not have a balance for a payment plan.");
    }

    const { error } = await supabase.from("payment_plans").insert({
      practice_id: context.practiceId,
      patient_id: patientId,
      statement_id: statementId || null,
      monthly_amount: monthlyAmount,
      total_amount: totalAmount,
      term_months: termMonths,
      status: "proposed",
      next_due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    });

    if (error) {
      throw new Error(error.message);
    }

    revalidatePath("/payments");
    return success("Payment plan created.");
  });
}

export async function openCollectionCaseAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const patientId = compactString(formData.get("patient_id"));
    const statementId = compactString(formData.get("statement_id"));
    const note = compactString(formData.get("note"));

    if (!patientId) {
      return failure("Patient is required.");
    }

    const [{ data: ledger, error: ledgerError }, { data: openCase, error: openCaseError }] =
      await Promise.all([
        supabase
          .from("patient_ledgers")
          .select("patient_balance_amount")
          .eq("practice_id", context.practiceId)
          .eq("patient_id", patientId)
          .maybeSingle(),
        supabase
          .from("collection_cases")
          .select("id")
          .eq("practice_id", context.practiceId)
          .eq("patient_id", patientId)
          .in("stage", ["new", "active", "on_hold"])
          .maybeSingle(),
      ]);

    if (ledgerError) {
      throw new Error(ledgerError.message);
    }

    if (openCaseError) {
      throw new Error(openCaseError.message);
    }

    if (openCase) {
      return failure("An open collection case already exists for this patient.");
    }

    const balanceAmount = Number(ledger?.patient_balance_amount ?? 0);

    if (balanceAmount <= 0) {
      return failure("This patient does not have an outstanding balance for collections.");
    }

    const { data: collectionCase, error } = await supabase
      .from("collection_cases")
      .insert({
        practice_id: context.practiceId,
        patient_id: patientId,
        statement_id: statementId || null,
        stage: "new",
        owner_user_id: context.userId,
        balance_amount: balanceAmount,
        next_follow_up_on: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      })
      .select("id")
      .single();

    if (error || !collectionCase) {
      throw new Error(error?.message ?? "Failed to open collection case.");
    }

    const { error: actionError } = await supabase.from("collection_actions").insert({
      practice_id: context.practiceId,
      collection_case_id: collectionCase.id,
      action_type: "opened",
      note: note || "Collection case opened from payments workspace.",
      actor_user_id: context.userId,
    });

    if (actionError) {
      throw new Error(actionError.message);
    }

    revalidatePath("/payments");
    return success("Collection case opened.");
  });
}

export async function runDenialPredictionAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const claimId = compactString(formData.get("claim_id"));

    if (!claimId) {
      return failure("Claim is required.");
    }

    const startedAt = Date.now();

    const { data: claim, error: claimError } = await supabase
      .from("claims")
      .select(
        "id, claim_number, status, total_charge_amount, patient_responsibility_amount, expected_payment_amount, patient_id, payer_id, insurance_id, patients(first_name, last_name), payers(name), patient_insurances(member_id, subscriber_relationship), encounters(status, encounter_note, place_of_service, encounter_diagnoses(diagnosis_order, is_primary, diagnosis_codes(code))), claim_lines(line_number, procedure_code, units, modifier_codes, diagnosis_pointers, charge_amount), claim_edits(severity, edit_code, message)",
      )
      .eq("practice_id", context.practiceId)
      .eq("id", claimId)
      .single();

    if (claimError || !claim) {
      throw new Error(claimError?.message ?? "Claim not found.");
    }

    const { data: promptVersion } = await supabase
      .from("ai_prompt_versions")
      .select("id, version_name, prompt_template")
      .eq("feature_type", "denial_prediction")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const patient = firstRelation<{ first_name: string; last_name: string }>(claim.patients);
    const payer = firstRelation<{ name: string }>(claim.payers);
    const insurance = firstRelation<{ member_id: string | null; subscriber_relationship: string | null }>(
      claim.patient_insurances,
    );
    const encounter = firstRelation<{
      status: string | null;
      encounter_note: string | null;
      place_of_service: string | null;
      encounter_diagnoses:
        | {
            diagnosis_order: number;
            is_primary: boolean;
            diagnosis_codes: { code: string }[] | { code: string } | null;
          }[]
        | null;
    }>(claim.encounters);

    const { data: aiRun, error: aiRunError } = await supabase
      .from("ai_runs")
      .insert({
        practice_id: context.practiceId,
        feature_type: "denial_prediction",
        status: "queued",
        source_entity_type: "claim",
        source_entity_id: claim.id,
        prompt_version_id: promptVersion?.id ?? null,
        model_name: process.env.OPENAI_API_KEY ? process.env.OPENAI_DENIAL_MODEL || "gpt-4o-mini" : "heuristic-fallback",
        input_payload: {
          claim_id: claim.id,
          claim_number: claim.claim_number,
        },
      })
      .select("id")
      .single();

    if (aiRunError || !aiRun) {
      throw new Error(aiRunError?.message ?? "Failed to initialize AI run.");
    }

    try {
      const predictionResponse = await generateDenialPrediction(
        {
          claimId: claim.id,
          claimNumber: claim.claim_number,
          status: claim.status,
          totalChargeAmount: Number(claim.total_charge_amount ?? 0),
          patientResponsibilityAmount: Number(claim.patient_responsibility_amount ?? 0),
          expectedPaymentAmount: Number(claim.expected_payment_amount ?? 0),
          payerName: payer?.name ?? null,
          patientName: patient ? `${patient.first_name} ${patient.last_name}` : null,
          encounterStatus: encounter?.status ?? null,
          encounterNote: encounter?.encounter_note ?? null,
          placeOfService: encounter?.place_of_service ?? null,
          insuranceMemberId: insurance?.member_id ?? null,
          subscriberRelationship: insurance?.subscriber_relationship ?? null,
          claimEdits: (claim.claim_edits ?? []).map((edit) => ({
            severity: edit.severity,
            editCode: edit.edit_code,
            message: edit.message,
          })),
          claimLines: (claim.claim_lines ?? []).map((line) => ({
            lineNumber: line.line_number,
            procedureCode: line.procedure_code,
            units: line.units,
            modifierCodes: line.modifier_codes ?? [],
            diagnosisPointers: line.diagnosis_pointers ?? [],
            chargeAmount: Number(line.charge_amount ?? 0),
          })),
          diagnosisSummary: (encounter?.encounter_diagnoses ?? []).map((diagnosis) => ({
            code: firstRelation<{ code: string }>(diagnosis.diagnosis_codes)?.code ?? "UNKNOWN",
            isPrimary: diagnosis.is_primary,
            diagnosisOrder: diagnosis.diagnosis_order,
          })),
        },
        promptVersion?.prompt_template ?? null,
        context.practiceId,
      );

      const prediction: DenialPredictionResult = predictionResponse.prediction;

      const { error: aiRunUpdateError } = await supabase
        .from("ai_runs")
        .update({
          status: "completed",
          model_name: predictionResponse.modelName,
          latency_ms: Date.now() - startedAt,
          output_payload: prediction,
          token_usage: predictionResponse.tokenUsage,
        })
        .eq("id", aiRun.id)
        .eq("practice_id", context.practiceId);

      if (aiRunUpdateError) {
        throw new Error(aiRunUpdateError.message);
      }

      const { error: predictionError } = await supabase.from("ai_denial_predictions").insert({
        practice_id: context.practiceId,
        claim_id: claim.id,
        ai_run_id: aiRun.id,
        risk_score: prediction.risk_score,
        risk_level: prediction.risk_level,
        confidence: prediction.confidence,
        top_reasons: prediction.top_reasons,
        recommended_actions: prediction.recommended_actions,
        missing_fields: prediction.missing_fields,
      });

      if (predictionError) {
        throw new Error(predictionError.message);
      }

      revalidatePath("/claims");
      return success(
        `AI denial prediction complete: ${prediction.risk_level} risk at ${prediction.risk_score}/100.`,
      );
    } catch (error) {
      await supabase
        .from("ai_runs")
        .update({
          status: "failed",
          latency_ms: Date.now() - startedAt,
          output_payload: {
            error: error instanceof Error ? error.message : "Prediction failed.",
          },
        })
        .eq("id", aiRun.id)
        .eq("practice_id", context.practiceId);

      throw error;
    }
  });
}

export async function recordDenialPredictionFeedbackAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const aiRunId = compactString(formData.get("ai_run_id"));
    const outcome = compactString(formData.get("outcome"));

    if (!aiRunId || !outcome) {
      return failure("Prediction feedback is incomplete.");
    }

    if (!["accepted", "rejected", "edited"].includes(outcome)) {
      return failure("Feedback outcome is invalid.");
    }

    const { error } = await supabase.from("ai_feedback").insert({
      practice_id: context.practiceId,
      ai_run_id: aiRunId,
      outcome,
      feedback_note: compactString(formData.get("feedback_note")) || null,
      actor_user_id: context.userId,
    });

    if (error) {
      throw new Error(error.message);
    }

    revalidatePath("/claims");
    return success(`Prediction feedback saved as ${outcome}.`);
  });
}

export async function createPriorAuthorizationAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const patientId = compactString(formData.get("patient_id"));
    const payerId = compactString(formData.get("payer_id"));
    const procedureCode = compactString(formData.get("procedure_code"));
    const requestedAt = compactString(formData.get("requested_at"));
    const expiresOn = compactString(formData.get("expires_on"));
    const note = compactString(formData.get("note"));

    if (!patientId || !payerId || !procedureCode) {
      return failure("Patient, payer, and procedure code are required.");
    }

    await ensureRecord("patients", patientId, context.practiceId);
    await ensureRecord("payers", payerId, context.practiceId);

    if (requestedAt) {
      parseDateString(requestedAt, "Requested date");
    }

    if (expiresOn) {
      parseDateString(expiresOn, "Expiration date");
    }

    const { data: priorAuth, error } = await supabase
      .from("prior_authorizations")
      .insert({
        practice_id: context.practiceId,
        patient_id: patientId,
        payer_id: payerId,
        procedure_code: procedureCode,
        status: "requested",
        requested_at: requestedAt ? new Date(requestedAt).toISOString() : new Date().toISOString(),
        expires_on: expiresOn || null,
      })
      .select("id")
      .single();

    if (error || !priorAuth) {
      throw new Error(error?.message ?? "Failed to create prior authorization.");
    }

    const { error: eventError } = await supabase.from("prior_authorization_events").insert({
      practice_id: context.practiceId,
      prior_authorization_id: priorAuth.id,
      status: "requested",
      note: note || "Prior authorization request opened from staff workspace.",
      actor_user_id: context.userId,
    });

    if (eventError) {
      throw new Error(eventError.message);
    }

    await writeAuditLog(supabase, {
      practiceId: context.practiceId,
      actorUserId: context.userId,
      entityType: "prior_authorization",
      entityId: priorAuth.id,
      action: "create",
      details: { patientId, payerId, procedureCode },
    });

    revalidatePath("/prior-auth");
    return success("Prior authorization request created.");
  });
}

export async function updatePriorAuthorizationAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const priorAuthorizationId = compactString(formData.get("prior_authorization_id"));
    const status = compactString(formData.get("status"));
    const authorizationNumber = compactString(formData.get("authorization_number"));
    const expiresOn = compactString(formData.get("expires_on"));
    const note = compactString(formData.get("note"));

    if (!priorAuthorizationId || !status) {
      return failure("Prior authorization and status are required.");
    }

    if (!PRIOR_AUTH_STATUSES.includes(status as (typeof PRIOR_AUTH_STATUSES)[number])) {
      return failure("Prior authorization status is invalid.");
    }

    await ensureRecord("prior_authorizations", priorAuthorizationId, context.practiceId);

    if (expiresOn) {
      parseDateString(expiresOn, "Expiration date");
    }

    const { error } = await supabase
      .from("prior_authorizations")
      .update({
        status,
        authorization_number: authorizationNumber || null,
        expires_on: expiresOn || null,
      })
      .eq("id", priorAuthorizationId)
      .eq("practice_id", context.practiceId);

    if (error) {
      throw new Error(error.message);
    }

    const { error: eventError } = await supabase.from("prior_authorization_events").insert({
      practice_id: context.practiceId,
      prior_authorization_id: priorAuthorizationId,
      status,
      note: note || `Prior authorization moved to ${status}.`,
      actor_user_id: context.userId,
    });

    if (eventError) {
      throw new Error(eventError.message);
    }

    await writeAuditLog(supabase, {
      practiceId: context.practiceId,
      actorUserId: context.userId,
      entityType: "prior_authorization",
      entityId: priorAuthorizationId,
      action: "update",
      details: { status, authorizationNumber: authorizationNumber || null },
    });

    revalidatePath("/prior-auth");
    return success(`Prior authorization updated to ${status}.`);
  });
}

export async function createWorkflowRuleAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const ruleName = compactString(formData.get("rule_name"));
    const triggerEvent = compactString(formData.get("trigger_event"));
    const ruleStatus = compactString(formData.get("rule_status")) || "draft";
    const conditions = parseJsonValue<Record<string, unknown>>(
      compactString(formData.get("conditions_json")),
      "Conditions",
      {},
    );
    const actions = parseJsonValue<Array<Record<string, unknown>>>(
      compactString(formData.get("actions_json")),
      "Actions",
      [],
    );

    if (!ruleName || !triggerEvent) {
      return failure("Rule name and trigger event are required.");
    }

    if (!WORKFLOW_RULE_STATUSES.includes(ruleStatus as (typeof WORKFLOW_RULE_STATUSES)[number])) {
      return failure("Workflow rule status is invalid.");
    }

    const { data: rule, error } = await supabase
      .from("workflow_rules")
      .insert({
        practice_id: context.practiceId,
        rule_name: ruleName,
        trigger_event: triggerEvent,
        rule_status: ruleStatus,
        conditions,
        actions,
      })
      .select("id")
      .single();

    if (error || !rule) {
      throw new Error(error?.message ?? "Failed to create workflow rule.");
    }

    await writeAuditLog(supabase, {
      practiceId: context.practiceId,
      actorUserId: context.userId,
      entityType: "workflow_rule",
      entityId: rule.id,
      action: "create",
      details: { ruleName, triggerEvent, ruleStatus },
    });

    revalidatePath("/settings");
    return success("Workflow rule created.");
  });
}

export async function updateWorkflowRuleAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const ruleId = compactString(formData.get("rule_id"));
    const ruleName = compactString(formData.get("rule_name"));
    const triggerEvent = compactString(formData.get("trigger_event"));
    const ruleStatus = compactString(formData.get("rule_status"));
    const conditions = parseJsonValue<Record<string, unknown>>(
      compactString(formData.get("conditions_json")),
      "Conditions",
      {},
    );
    const actions = parseJsonValue<Array<Record<string, unknown>>>(
      compactString(formData.get("actions_json")),
      "Actions",
      [],
    );

    if (!ruleId || !ruleName || !triggerEvent || !ruleStatus) {
      return failure("Workflow rule fields are incomplete.");
    }

    if (!WORKFLOW_RULE_STATUSES.includes(ruleStatus as (typeof WORKFLOW_RULE_STATUSES)[number])) {
      return failure("Workflow rule status is invalid.");
    }

    await ensureRecord("workflow_rules", ruleId, context.practiceId);

    const { error } = await supabase
      .from("workflow_rules")
      .update({
        rule_name: ruleName,
        trigger_event: triggerEvent,
        rule_status: ruleStatus,
        conditions,
        actions,
      })
      .eq("id", ruleId)
      .eq("practice_id", context.practiceId);

    if (error) {
      throw new Error(error.message);
    }

    await writeAuditLog(supabase, {
      practiceId: context.practiceId,
      actorUserId: context.userId,
      entityType: "workflow_rule",
      entityId: ruleId,
      action: "update",
      details: { ruleName, triggerEvent, ruleStatus },
    });

    revalidatePath("/settings");
    return success("Workflow rule updated.");
  });
}

export async function runBatchJobAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const jobType = compactString(formData.get("job_type"));
    const currentStatus = compactString(formData.get("current_status"));
    const targetStatus = compactString(formData.get("target_status"));
    const paymentSource = compactString(formData.get("payment_source"));
    const ownerUserId = compactString(formData.get("owner_user_id"));
    const limit = parsePositiveInteger(compactString(formData.get("limit")) || "10", "Limit");
    const startedAt = new Date().toISOString();

    if (!jobType) {
      return failure("Batch job type is required.");
    }

    const inputFilters = {
      currentStatus: currentStatus || null,
      targetStatus: targetStatus || null,
      paymentSource: paymentSource || null,
      ownerUserId: ownerUserId || null,
      limit,
    };

    const { data: batchJob, error: batchError } = await supabase
      .from("batch_jobs")
      .insert({
        practice_id: context.practiceId,
        job_type: jobType,
        job_status: "running",
        input_filters: inputFilters,
        started_at: startedAt,
        created_by: context.userId,
      })
      .select("id")
      .single();

    if (batchError || !batchJob) {
      throw new Error(batchError?.message ?? "Failed to create batch job.");
    }

    let resultSummary: Record<string, unknown> = {};

    if (jobType === "claim_status_batch") {
      if (!targetStatus || !CLAIM_STATUSES.includes(targetStatus as (typeof CLAIM_STATUSES)[number])) {
        return failure("Claim target status is invalid.");
      }

      let query = supabase
        .from("claims")
        .select("id, claim_number, status")
        .eq("practice_id", context.practiceId)
        .limit(limit)
        .order("created_at", { ascending: false });

      if (currentStatus && currentStatus !== "all") {
        query = query.eq("status", currentStatus);
      }

      const { data: claims, error } = await query;

      if (error) {
        throw new Error(error.message);
      }

      const claimIds = (claims ?? []).map((claim) => claim.id);

      if (claimIds.length > 0) {
        const { error: updateError } = await supabase
          .from("claims")
          .update({ status: targetStatus })
          .in("id", claimIds)
          .eq("practice_id", context.practiceId);

        if (updateError) {
          throw new Error(updateError.message);
        }

        const { error: eventsError } = await supabase.from("claim_status_events").insert(
          claimIds.map((claimId) => ({
            practice_id: context.practiceId,
            claim_id: claimId,
            status: targetStatus,
            note: `Batch job updated claim to ${targetStatus.replaceAll("_", " ")}.`,
            actor_user_id: context.userId,
          })),
        );

        if (eventsError) {
          throw new Error(eventsError.message);
        }
      }

      resultSummary = {
        processedCount: claimIds.length,
        entityType: "claim",
        targetStatus,
      };
    } else if (jobType === "denial_follow_up_batch") {
      if (!targetStatus || !DENIAL_STATUSES.includes(targetStatus as (typeof DENIAL_STATUSES)[number])) {
        return failure("Denial target status is invalid.");
      }

      let query = supabase
        .from("denials")
        .select("id, denial_code, status")
        .eq("practice_id", context.practiceId)
        .limit(limit)
        .order("created_at", { ascending: false });

      if (currentStatus && currentStatus !== "all") {
        query = query.eq("status", currentStatus);
      }

      const { data: denials, error } = await query;

      if (error) {
        throw new Error(error.message);
      }

      const denialIds = (denials ?? []).map((denial) => denial.id);

      if (denialIds.length > 0) {
        const { error: updateError } = await supabase
          .from("denials")
          .update({
            status: targetStatus,
            owner_user_id: ownerUserId || null,
          })
          .in("id", denialIds)
          .eq("practice_id", context.practiceId);

        if (updateError) {
          throw new Error(updateError.message);
        }

        const { error: actionsError } = await supabase.from("denial_actions").insert(
          denialIds.map((denialId) => ({
            practice_id: context.practiceId,
            denial_id: denialId,
            action_type: "batch_update",
            action_note: `Batch job moved denial to ${targetStatus.replaceAll("_", " ")}.`,
            actor_user_id: context.userId,
          })),
        );

        if (actionsError) {
          throw new Error(actionsError.message);
        }
      }

      resultSummary = {
        processedCount: denialIds.length,
        entityType: "denial",
        targetStatus,
        ownerUserId: ownerUserId || null,
      };
    } else if (jobType === "payment_reconciliation_batch") {
      let query = supabase
        .from("payments")
        .select("id, claim_id, patient_id, source")
        .eq("practice_id", context.practiceId)
        .limit(limit)
        .order("received_at", { ascending: false });

      if (paymentSource && paymentSource !== "all") {
        query = query.eq("source", paymentSource);
      }

      const { data: payments, error } = await query;

      if (error) {
        throw new Error(error.message);
      }

      const uniqueClaims = [...new Set((payments ?? []).map((payment) => payment.claim_id).filter(Boolean))];
      const uniquePatients = [...new Set((payments ?? []).map((payment) => payment.patient_id).filter(Boolean))];

      for (const claimId of uniqueClaims) {
        await recalculateClaimPaymentState(supabase, context.practiceId, claimId as string, context.userId);
      }

      for (const patientId of uniquePatients) {
        await recalculatePatientLedger(supabase, context.practiceId, patientId as string);
      }

      resultSummary = {
        processedCount: (payments ?? []).length,
        claimCount: uniqueClaims.length,
        patientCount: uniquePatients.length,
        entityType: "payment",
      };
    } else {
      return failure("Unsupported batch job type.");
    }

    const { error: finalizeError } = await supabase
      .from("batch_jobs")
      .update({
        job_status: "completed",
        finished_at: new Date().toISOString(),
        result_summary: resultSummary,
      })
      .eq("id", batchJob.id)
      .eq("practice_id", context.practiceId);

    if (finalizeError) {
      throw new Error(finalizeError.message);
    }

    await writeAuditLog(supabase, {
      practiceId: context.practiceId,
      actorUserId: context.userId,
      entityType: "batch_job",
      entityId: batchJob.id,
      action: "run",
      details: { jobType, ...resultSummary },
    });

    revalidatePath("/settings");
    revalidatePath("/claims");
    revalidatePath("/denials");
    revalidatePath("/payments");
    return success("Batch job completed.");
  });
}

export async function createAccountingExportAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const exportName = compactString(formData.get("export_name"));
    const sourceScope = compactString(formData.get("source_scope")) || "mixed";
    const lineLimit = parsePositiveInteger(compactString(formData.get("line_limit")) || "20", "Line limit");

    if (!exportName) {
      return failure("Export name is required.");
    }

    const { data: exportRun, error } = await supabase
      .from("accounting_exports")
      .insert({
        practice_id: context.practiceId,
        export_name: exportName,
        export_format: "csv",
        export_status: "running",
        created_by: context.userId,
      })
      .select("id")
      .single();

    if (error || !exportRun) {
      throw new Error(error?.message ?? "Failed to create accounting export.");
    }

    const lines: Array<{
      practice_id: string;
      accounting_export_id: string;
      source_type: string;
      source_id: string;
      debit_amount: number;
      credit_amount: number;
      description: string;
    }> = [];

    if (sourceScope === "payments" || sourceScope === "mixed") {
      const { data: payments, error: paymentsError } = await supabase
        .from("payments")
        .select("id, amount, source, reference_number, received_at")
        .eq("practice_id", context.practiceId)
        .order("received_at", { ascending: false })
        .limit(lineLimit);

      if (paymentsError) {
        throw new Error(paymentsError.message);
      }

      (payments ?? []).forEach((payment) => {
        lines.push({
          practice_id: context.practiceId,
          accounting_export_id: exportRun.id,
          source_type: "payment",
          source_id: payment.id,
          debit_amount: 0,
          credit_amount: roundAmount(Number(payment.amount ?? 0)),
          description: `${payment.source} payment ${payment.reference_number ?? payment.id}`,
        });
      });
    }

    if (sourceScope === "statements" || sourceScope === "mixed") {
      const { data: statements, error: statementsError } = await supabase
        .from("statements")
        .select("id, statement_number, total_amount, statement_date")
        .eq("practice_id", context.practiceId)
        .order("statement_date", { ascending: false })
        .limit(lineLimit);

      if (statementsError) {
        throw new Error(statementsError.message);
      }

      (statements ?? []).forEach((statement) => {
        lines.push({
          practice_id: context.practiceId,
          accounting_export_id: exportRun.id,
          source_type: "statement",
          source_id: statement.id,
          debit_amount: roundAmount(Number(statement.total_amount ?? 0)),
          credit_amount: 0,
          description: `Statement ${statement.statement_number}`,
        });
      });
    }

    if (lines.length > 0) {
      const { error: linesError } = await supabase.from("accounting_export_lines").insert(lines);

      if (linesError) {
        throw new Error(linesError.message);
      }
    }

    const { error: finalizeError } = await supabase
      .from("accounting_exports")
      .update({ export_status: "completed" })
      .eq("id", exportRun.id)
      .eq("practice_id", context.practiceId);

    if (finalizeError) {
      throw new Error(finalizeError.message);
    }

    await writeAuditLog(supabase, {
      practiceId: context.practiceId,
      actorUserId: context.userId,
      entityType: "accounting_export",
      entityId: exportRun.id,
      action: "generate",
      details: { exportName, sourceScope, lineCount: lines.length },
    });

    revalidatePath("/settings");
    return success(`Accounting export generated with ${lines.length} lines.`);
  });
}

export async function createDocumentAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const context = await getStaffContext();
    const fileName = compactString(formData.get("file_name"));
    const mimeType = compactString(formData.get("mime_type"));
    const bucketName = compactString(formData.get("bucket_name")) || "internal-docs";
    let entityType = compactString(formData.get("entity_type"));
    let entityId = compactString(formData.get("entity_id"));
    const linkTarget = compactString(formData.get("link_target"));

    if ((!entityType || !entityId) && linkTarget.includes(":")) {
      const [parsedEntityType, parsedEntityId] = linkTarget.split(":");
      entityType = entityType || parsedEntityType;
      entityId = entityId || parsedEntityId;
    }

    if (!fileName || !entityType || !entityId) {
      return failure("File name, entity type, and linked record are required.");
    }

    const entityMap: Record<string, string> = {
      patient: "patients",
      claim: "claims",
      denial: "denials",
      prior_authorization: "prior_authorizations",
    };
    const tableName = entityMap[entityType];

    if (!tableName) {
      return failure("Document link type is invalid.");
    }

    await ensureRecord(tableName, entityId, context.practiceId);

    const storagePath = `${entityType}/${entityId}/${Date.now()}-${normalizeFileName(fileName)}`;

    const { data: document, error } = await supabase
      .from("documents")
      .insert({
        practice_id: context.practiceId,
        bucket_name: bucketName,
        storage_path: storagePath,
        file_name: fileName,
        mime_type: mimeType || null,
        uploaded_by: context.userId,
      })
      .select("id")
      .single();

    if (error || !document) {
      throw new Error(error?.message ?? "Failed to create document record.");
    }

    const { error: linkError } = await supabase.from("document_links").insert({
      practice_id: context.practiceId,
      document_id: document.id,
      entity_type: entityType,
      entity_id: entityId,
    });

    if (linkError) {
      throw new Error(linkError.message);
    }

    await writeAuditLog(supabase, {
      practiceId: context.practiceId,
      actorUserId: context.userId,
      entityType: "document",
      entityId: document.id,
      action: "create",
      details: { fileName, entityType, entityId, bucketName },
    });

    revalidatePath("/documents");
    return success("Document linked successfully.");
  });
}
