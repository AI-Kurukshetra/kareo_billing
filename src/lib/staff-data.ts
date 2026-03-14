import { redirect } from "next/navigation";
import { getCurrentUserAccess } from "@/lib/auth-access";
import { createClient } from "@/lib/supabase/server";

type StaffContext = {
  userId: string;
  fullName: string;
  practiceId: string;
  practiceName: string;
  role: string;
};

type MetricCard = {
  label: string;
  value: string;
  change: string;
};

type QueueCard = {
  title: string;
  subtitle: string;
  status: string;
};

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? value[0] ?? null : value;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 1,
  }).format(amount);
}

export async function getStaffContext(): Promise<StaffContext> {
  const access = await getCurrentUserAccess({ bootstrapStaff: true });

  if (!access) {
    redirect("/login");
  }

  if (!access.hasStaffAccess) {
    redirect(access.hasPortalAccess ? "/portal" : "/login");
  }

  const supabase = await createClient();
  const currentUser = access.user;

  async function loadMembership() {
    return supabase
      .from("practice_memberships")
      .select("practice_id, role, practices(name)")
      .eq("user_id", currentUser.id)
      .eq("status", "active")
      .limit(1);
  }

  let { data: memberships, error } = await loadMembership();

  if (error) {
    throw new Error(error.message);
  }

  let membership = memberships?.[0];

  if (!membership) {
    const { error: bootstrapError } = await supabase.rpc("ensure_current_user_staff_context");

    if (bootstrapError) {
      throw new Error(bootstrapError.message);
    }

    const retried = await loadMembership();

    if (retried.error) {
      throw new Error(retried.error.message);
    }

    membership = retried.data?.[0];

    if (!membership) {
      throw new Error(
        "No active practice membership found for this user after automatic bootstrap.",
      );
    }
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", currentUser.id)
    .maybeSingle();

  if (profileError) {
    throw new Error(profileError.message);
  }

  const practiceName =
    firstRelation<{ name: string }>(membership.practices)?.name ?? "SmartRCM Practice";

  return {
    userId: currentUser.id,
    fullName: profile?.full_name ?? access.fullName,
    practiceId: membership.practice_id,
    practiceName,
    role: membership.role,
  };
}

export async function getDashboardData() {
  const supabase = await createClient();
  const context = await getStaffContext();

  const [
    patientCount,
    scheduledCount,
    encounterCount,
    claimCount,
    denialCount,
    ledgerRows,
    riskClaims,
    openDenials,
    upcomingAppointments,
  ] = await Promise.all([
    supabase.from("patients").select("id", { count: "exact", head: true }).eq("practice_id", context.practiceId),
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("practice_id", context.practiceId)
      .in("status", ["scheduled", "checked_in"]),
    supabase
      .from("encounters")
      .select("id", { count: "exact", head: true })
      .eq("practice_id", context.practiceId)
      .in("status", ["draft", "ready_for_coding", "ready_for_claim"]),
    supabase
      .from("claims")
      .select("id", { count: "exact", head: true })
      .eq("practice_id", context.practiceId)
      .in("status", ["ready_for_review", "ready_to_submit", "submitted", "in_process"]),
    supabase
      .from("denials")
      .select("id", { count: "exact", head: true })
      .eq("practice_id", context.practiceId)
      .neq("status", "resolved"),
    supabase
      .from("patient_ledgers")
      .select("patient_balance_amount")
      .eq("practice_id", context.practiceId),
    supabase
      .from("claims")
      .select("claim_number, status, patient_responsibility_amount")
      .eq("practice_id", context.practiceId)
      .in("status", ["ready_for_review", "ready_to_submit"])
      .limit(3),
    supabase
      .from("denials")
      .select("denial_code, denial_reason, status")
      .eq("practice_id", context.practiceId)
      .neq("status", "resolved")
      .limit(3),
    supabase
      .from("appointments")
      .select("reason_for_visit, status")
      .eq("practice_id", context.practiceId)
      .order("appointment_at", { ascending: true })
      .limit(3),
  ]);

  const balanceAmount =
    ledgerRows.data?.reduce((total, row) => total + Number(row.patient_balance_amount ?? 0), 0) ?? 0;

  const metrics: MetricCard[] = [
    {
      label: "Active patients",
      value: String(patientCount.count ?? 0),
      change: `${scheduledCount.count ?? 0} visits still on today's schedule`,
    },
    {
      label: "Open encounters",
      value: String(encounterCount.count ?? 0),
      change: "Ready for coding or claim generation",
    },
    {
      label: "Claims in motion",
      value: String(claimCount.count ?? 0),
      change: `${denialCount.count ?? 0} denials still unresolved`,
    },
    {
      label: "Patient A/R",
      value: formatCurrency(balanceAmount),
      change: "Pulled from live patient ledger balances",
    },
  ];

  const queues: QueueCard[] = [
    ...(riskClaims.data ?? []).map((claim) => ({
      title: `Claim ${claim.claim_number}`,
      subtitle: `Claim is ${claim.status.replaceAll("_", " ")} with patient balance ${formatCurrency(
        Number(claim.patient_responsibility_amount ?? 0),
      )}.`,
      status: "Claim review",
    })),
    ...(openDenials.data ?? []).map((denial) => ({
      title: `${denial.denial_code} denial`,
      subtitle: denial.denial_reason,
      status: denial.status.replaceAll("_", " "),
    })),
    ...(upcomingAppointments.data ?? []).map((appointment) => ({
      title: appointment.reason_for_visit ?? "Scheduled visit",
      subtitle: "Upcoming appointment still needs intake and eligibility confirmation.",
      status: appointment.status.replaceAll("_", " "),
    })),
  ].slice(0, 6);

  return {
    context,
    metrics,
    queues,
  };
}

export async function getPatientsPageData() {
  const supabase = await createClient();
  const context = await getStaffContext();

  const [{ data: patients, error }, { data: payers }, { data: payerPlans }] = await Promise.all([
    supabase
      .from("patients")
      .select(
        "id, medical_record_number, first_name, last_name, date_of_birth, sex, email, phone, preferred_language, billing_status, patient_since, patient_contacts(address_line_1, city, state, postal_code, emergency_contact_name, emergency_contact_phone, guarantor_name, guarantor_relationship), patient_insurances(id, member_id, coverage_rank, active, payer_id, payer_plan_id, group_number, subscriber_name, subscriber_relationship, effective_start, effective_end, copay_amount, deductible_amount)",
      )
      .eq("practice_id", context.practiceId)
      .order("created_at", { ascending: false }),
    supabase.from("payers").select("id, name").eq("practice_id", context.practiceId).order("name"),
    supabase
      .from("payer_plans")
      .select("id, payer_id, plan_name")
      .eq("practice_id", context.practiceId)
      .order("plan_name"),
  ]);

  if (error) {
    throw new Error(error.message);
  }

  return {
    context,
    patients: patients ?? [],
    payers: payers ?? [],
    payerPlans: payerPlans ?? [],
  };
}

export async function getAppointmentsPageData() {
  const supabase = await createClient();
  const context = await getStaffContext();

  const [{ data: appointments, error }, { data: patients }, { data: providers }, { data: eligibilityChecks }] =
    await Promise.all([
    supabase
      .from("appointments")
      .select(
        "id, patient_id, provider_id, appointment_at, duration_minutes, reason_for_visit, location, status, patients(first_name, last_name, medical_record_number, patient_insurances(id, member_id, coverage_rank, active, effective_start, effective_end, copay_amount, deductible_amount, payers(name), payer_plans(plan_name))), providers(first_name, last_name, provider_type)",
      )
      .eq("practice_id", context.practiceId)
      .order("appointment_at", { ascending: true }),
    supabase
      .from("patients")
      .select("id, first_name, last_name, medical_record_number")
      .eq("practice_id", context.practiceId)
      .order("first_name"),
    supabase
      .from("providers")
      .select("id, first_name, last_name, provider_type")
      .eq("practice_id", context.practiceId)
      .order("first_name"),
    supabase
      .from("eligibility_checks")
      .select(
        "id, appointment_id, coverage_status, copay_amount, deductible_remaining, response_payload, checked_at",
      )
      .eq("practice_id", context.practiceId)
      .order("checked_at", { ascending: false }),
  ]);

  if (error) {
    throw new Error(error.message);
  }

  const latestEligibilityByAppointment = new Map<
    string,
    NonNullable<typeof eligibilityChecks>[number]
  >();

  (eligibilityChecks ?? []).forEach((check) => {
    if (!check.appointment_id || latestEligibilityByAppointment.has(check.appointment_id)) {
      return;
    }

    latestEligibilityByAppointment.set(check.appointment_id, check);
  });

  return {
    context,
    appointments: (appointments ?? []).map((appointment) => ({
      ...appointment,
      latest_eligibility_check: latestEligibilityByAppointment.get(appointment.id) ?? null,
    })),
    patients: patients ?? [],
    providers: providers ?? [],
  };
}

export async function getEncountersPageData() {
  const supabase = await createClient();
  const context = await getStaffContext();

  const [
    { data: encounters, error },
    { data: sourceAppointments },
    { data: diagnosisCodes },
    { data: procedureCodes },
  ] = await Promise.all([
    supabase
      .from("encounters")
      .select(
        "id, appointment_id, encounter_number, encounter_date, status, encounter_note, place_of_service, patients(first_name, last_name), providers(first_name, last_name), appointments(reason_for_visit, appointment_at), encounter_diagnoses(id, diagnosis_order, is_primary, diagnosis_codes(code, short_description)), encounter_procedures(id, units, charge_amount, modifier_codes, diagnosis_pointers, procedure_codes(code, code_system, short_description)), ai_coding_suggestions(id, ai_run_id, suggested_diagnosis_codes, suggested_procedure_codes, modifier_suggestions, rationale, confidence, created_at)",
      )
      .eq("practice_id", context.practiceId)
      .order("encounter_date", { ascending: false }),
    supabase
      .from("appointments")
      .select("id, appointment_at, reason_for_visit, status, patients(first_name, last_name), providers(first_name, last_name)")
      .eq("practice_id", context.practiceId)
      .in("status", ["scheduled", "checked_in", "completed"])
      .order("appointment_at", { ascending: true }),
    supabase.from("diagnosis_codes").select("id, code, short_description").eq("active", true).order("code"),
    supabase
      .from("procedure_codes")
      .select("id, code, code_system, short_description")
      .eq("active", true)
      .order("code"),
  ]);

  if (error) {
    throw new Error(error.message);
  }

  return {
    context,
    encounters: encounters ?? [],
    sourceAppointments: (sourceAppointments ?? []).filter((appointment) =>
      !(encounters ?? []).some((encounter) => encounter.appointment_id === appointment.id),
    ),
    diagnosisCodes: diagnosisCodes ?? [],
    procedureCodes: procedureCodes ?? [],
  };
}

export async function getClaimsPageData() {
  const supabase = await createClient();
  const context = await getStaffContext();

  const [{ data: claims, error }, { data: sourceEncounters }] = await Promise.all([
    supabase
      .from("claims")
      .select(
        "id, encounter_id, patient_id, provider_id, payer_id, insurance_id, claim_number, status, total_charge_amount, total_allowed_amount, patient_responsibility_amount, expected_payment_amount, submitted_at, patients(first_name, last_name), payers(name), claim_lines(id, line_number, procedure_code, units, charge_amount, allowed_amount, diagnosis_pointers), claim_edits(id, severity, edit_code, message), claim_status_events(id, status, note, created_at), ai_denial_predictions(id, ai_run_id, risk_score, risk_level, confidence, top_reasons, recommended_actions, missing_fields, created_at)",
      )
      .eq("practice_id", context.practiceId)
      .order("created_at", { ascending: false }),
    supabase
      .from("encounters")
      .select(
        "id, encounter_number, encounter_date, status, place_of_service, encounter_note, patients(first_name, last_name, patient_insurances(id, payer_id, member_id, coverage_rank, active, payers(name))), encounter_diagnoses(id), encounter_procedures(id, charge_amount)",
      )
      .eq("practice_id", context.practiceId)
      .in("status", ["draft", "ready_for_coding", "ready_for_claim"])
      .order("encounter_date", { ascending: false }),
  ]);

  if (error) {
    throw new Error(error.message);
  }

  const sourceEncountersWithoutClaims = (sourceEncounters ?? []).filter((encounter) => {
    const hasClaim = (claims ?? []).some((claim) => claim.encounter_id === encounter.id);
    const hasProcedures = (encounter.encounter_procedures?.length ?? 0) > 0;
    const hasDiagnoses = (encounter.encounter_diagnoses?.length ?? 0) > 0;

    return !hasClaim && hasProcedures && hasDiagnoses;
  });

  return {
    context,
    claims: claims ?? [],
    sourceEncounters: sourceEncountersWithoutClaims,
  };
}

export async function getDenialsPageData() {
  const supabase = await createClient();
  const context = await getStaffContext();

  const [{ data: denials, error }, { data: claimOptions }, { data: owners }, { data: profiles }] = await Promise.all([
    supabase
      .from("denials")
      .select(
        "id, claim_id, owner_user_id, status, denial_code, denial_category, denial_reason, severity, due_date, appeal_deadline, claims(claim_number, status, patients(first_name, last_name)), denial_actions(id, action_type, action_note, created_at)",
      )
      .eq("practice_id", context.practiceId)
      .order("created_at", { ascending: false }),
    supabase
      .from("claims")
      .select("id, claim_number, status, patients(first_name, last_name)")
      .eq("practice_id", context.practiceId)
      .in("status", ["ready_to_submit", "submitted", "accepted", "in_process", "denied"])
      .order("created_at", { ascending: false }),
    supabase
      .from("practice_memberships")
      .select("user_id, role")
      .eq("practice_id", context.practiceId)
      .eq("status", "active")
      .order("created_at", { ascending: true }),
    supabase.from("profiles").select("id, full_name"),
  ]);

  if (error) {
    throw new Error(error.message);
  }

  return {
    context,
    denials: denials ?? [],
    claimOptions: claimOptions ?? [],
    owners: (owners ?? []).map((owner) => ({
      ...owner,
      full_name: profiles?.find((profile) => profile.id === owner.user_id)?.full_name ?? "Practice user",
    })),
  };
}

export async function getPaymentsPageData() {
  const supabase = await createClient();
  const context = await getStaffContext();

  const [
    { data: payments, error },
    { data: claimOptions },
    { data: ledgers },
    { data: statements },
    { data: paymentPlans },
    { data: collectionCases },
  ] = await Promise.all([
    supabase
      .from("payments")
      .select(
        "id, patient_id, claim_id, source, payment_method, amount, reference_number, received_at, claims(claim_number, status), patients(first_name, last_name)",
      )
      .eq("practice_id", context.practiceId)
      .order("received_at", { ascending: false }),
    supabase
      .from("claims")
      .select("id, claim_number, status, patient_id, patients(first_name, last_name)")
      .eq("practice_id", context.practiceId)
      .in("status", ["submitted", "accepted", "in_process", "denied", "partially_paid", "ready_to_submit"])
      .order("created_at", { ascending: false }),
    supabase
      .from("patient_ledgers")
      .select(
        "id, patient_id, balance_amount, insurance_balance_amount, patient_balance_amount, last_statement_at, last_payment_at, patients(first_name, last_name), statements(id, statement_number, status, due_date, total_amount), payment_plans(id, monthly_amount, total_amount, term_months, status, next_due_date), collection_cases(id, stage, balance_amount, next_follow_up_on)",
      )
      .eq("practice_id", context.practiceId)
      .order("patient_balance_amount", { ascending: false }),
    supabase
      .from("statements")
      .select("id, patient_id, statement_number, status, statement_date, due_date, total_amount, patients(first_name, last_name)")
      .eq("practice_id", context.practiceId)
      .order("statement_date", { ascending: false }),
    supabase
      .from("payment_plans")
      .select("id, patient_id, statement_id, monthly_amount, total_amount, term_months, status, next_due_date, patients(first_name, last_name)")
      .eq("practice_id", context.practiceId)
      .order("created_at", { ascending: false }),
    supabase
      .from("collection_cases")
      .select("id, patient_id, statement_id, stage, balance_amount, next_follow_up_on, patients(first_name, last_name)")
      .eq("practice_id", context.practiceId)
      .order("created_at", { ascending: false }),
  ]);

  if (error) {
    throw new Error(error.message);
  }

  return {
    context,
    payments: payments ?? [],
    claimOptions: claimOptions ?? [],
    ledgers: ledgers ?? [],
    statements: statements ?? [],
    paymentPlans: paymentPlans ?? [],
    collectionCases: collectionCases ?? [],
  };
}

export async function getPriorAuthPageData() {
  const supabase = await createClient();
  const context = await getStaffContext();

  const [
    { data: priorAuthorizations, error },
    { data: patients },
    { data: payers },
    { data: procedureCodes },
  ] = await Promise.all([
    supabase
      .from("prior_authorizations")
      .select(
        "id, patient_id, payer_id, procedure_code, status, authorization_number, requested_at, expires_on, patients(first_name, last_name), payers(name), prior_authorization_events(id, status, note, created_at)",
      )
      .eq("practice_id", context.practiceId)
      .order("requested_at", { ascending: false }),
    supabase
      .from("patients")
      .select("id, first_name, last_name, medical_record_number")
      .eq("practice_id", context.practiceId)
      .order("first_name"),
    supabase.from("payers").select("id, name").eq("practice_id", context.practiceId).order("name"),
    supabase
      .from("procedure_codes")
      .select("code, short_description, code_system")
      .eq("active", true)
      .in("code_system", ["CPT", "HCPCS"])
      .order("code"),
  ]);

  if (error) {
    throw new Error(error.message);
  }

  return {
    context,
    priorAuthorizations: priorAuthorizations ?? [],
    patients: patients ?? [],
    payers: payers ?? [],
    procedureCodes: procedureCodes ?? [],
  };
}

export async function getDocumentsPageData() {
  const supabase = await createClient();
  const context = await getStaffContext();

  const [
    { data: documents, error },
    { data: documentLinks },
    { data: patients },
    { data: claims },
    { data: denials },
  ] = await Promise.all([
    supabase
      .from("documents")
      .select("id, bucket_name, storage_path, file_name, mime_type, uploaded_by, created_at")
      .eq("practice_id", context.practiceId)
      .order("created_at", { ascending: false }),
    supabase
      .from("document_links")
      .select("id, document_id, entity_type, entity_id, created_at")
      .eq("practice_id", context.practiceId)
      .order("created_at", { ascending: false }),
    supabase
      .from("patients")
      .select("id, first_name, last_name, medical_record_number")
      .eq("practice_id", context.practiceId)
      .order("first_name"),
    supabase
      .from("claims")
      .select("id, claim_number, patients(first_name, last_name)")
      .eq("practice_id", context.practiceId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("denials")
      .select("id, denial_code, claims(claim_number)")
      .eq("practice_id", context.practiceId)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  if (error) {
    throw new Error(error.message);
  }

  return {
    context,
    documents: documents ?? [],
    documentLinks: documentLinks ?? [],
    patients: patients ?? [],
    claims: claims ?? [],
    denials: denials ?? [],
  };
}

export async function getSettingsPageData() {
  const supabase = await createClient();
  const context = await getStaffContext();

  const [
    { data: workflowRules, error },
    { data: batchJobs },
    { data: accountingExports },
    { data: auditLogs },
    { data: profiles },
    { data: claims },
    { data: denials },
    { data: payments },
  ] = await Promise.all([
    supabase
      .from("workflow_rules")
      .select("id, rule_name, trigger_event, rule_status, conditions, actions, created_at, updated_at")
      .eq("practice_id", context.practiceId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("batch_jobs")
      .select("id, job_type, job_status, input_filters, result_summary, started_at, finished_at, created_at")
      .eq("practice_id", context.practiceId)
      .order("created_at", { ascending: false }),
    supabase
      .from("accounting_exports")
      .select("id, export_name, export_format, export_status, created_at, accounting_export_lines(id, source_type, source_id, debit_amount, credit_amount, description, created_at)")
      .eq("practice_id", context.practiceId)
      .order("created_at", { ascending: false }),
    supabase
      .from("audit_logs")
      .select("id, actor_user_id, entity_type, entity_id, action, details, created_at")
      .eq("practice_id", context.practiceId)
      .order("created_at", { ascending: false })
      .limit(80),
    supabase.from("profiles").select("id, full_name"),
    supabase.from("claims").select("id, claim_number, status").eq("practice_id", context.practiceId),
    supabase.from("denials").select("id, denial_code, status").eq("practice_id", context.practiceId),
    supabase.from("payments").select("id, source, amount, received_at").eq("practice_id", context.practiceId),
  ]);

  if (error) {
    throw new Error(error.message);
  }

  return {
    context,
    workflowRules: workflowRules ?? [],
    batchJobs: batchJobs ?? [],
    accountingExports: (accountingExports ?? []).map((item) => ({
      ...item,
      accounting_export_lines: item.accounting_export_lines ?? [],
    })),
    auditLogs: (auditLogs ?? []).map((log) => ({
      ...log,
      actor_name: profiles?.find((profile) => profile.id === log.actor_user_id)?.full_name ?? "Practice user",
    })),
    claims: claims ?? [],
    denials: denials ?? [],
    payments: payments ?? [],
  };
}
