"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getStaffContext } from "@/lib/staff-data";

function compactString(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function buildReference(prefix: string) {
  const stamp = Date.now().toString().slice(-8);
  return `${prefix}-${stamp}`;
}

export async function createPatientAction(formData: FormData) {
  const supabase = await createClient();
  const context = await getStaffContext();

  const firstName = compactString(formData.get("first_name"));
  const lastName = compactString(formData.get("last_name"));
  const dateOfBirth = compactString(formData.get("date_of_birth"));

  if (!firstName || !lastName || !dateOfBirth) {
    throw new Error("First name, last name, and date of birth are required.");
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
      email: compactString(formData.get("email")) || null,
      phone: compactString(formData.get("phone")) || null,
      billing_status: "active",
      patient_since: new Date().toISOString().slice(0, 10),
    })
    .select("id")
    .single();

  if (error || !patient) {
    throw new Error(error?.message ?? "Failed to create patient.");
  }

  await supabase.from("patient_contacts").insert({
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
  });

  const payerId = compactString(formData.get("payer_id"));
  const memberId = compactString(formData.get("member_id"));

  if (payerId && memberId) {
    await supabase.from("patient_insurances").insert({
      practice_id: context.practiceId,
      patient_id: patient.id,
      payer_id: payerId,
      payer_plan_id: compactString(formData.get("payer_plan_id")) || null,
      coverage_rank: 1,
      member_id: memberId,
      group_number: compactString(formData.get("group_number")) || null,
      subscriber_name: compactString(formData.get("subscriber_name")) || `${firstName} ${lastName}`,
      subscriber_relationship: compactString(formData.get("subscriber_relationship")) || "Self",
      effective_start: compactString(formData.get("effective_start")) || null,
      copay_amount: compactString(formData.get("copay_amount")) || null,
      deductible_amount: compactString(formData.get("deductible_amount")) || null,
      active: true,
    });
  }

  revalidatePath("/patients");
  revalidatePath("/dashboard");
}

export async function createAppointmentAction(formData: FormData) {
  const supabase = await createClient();
  const context = await getStaffContext();

  const patientId = compactString(formData.get("patient_id"));
  const providerId = compactString(formData.get("provider_id"));
  const visitDate = compactString(formData.get("visit_date"));
  const visitTime = compactString(formData.get("visit_time"));

  if (!patientId || !providerId || !visitDate || !visitTime) {
    throw new Error("Patient, provider, date, and time are required.");
  }

  const appointmentAt = new Date(`${visitDate}T${visitTime}:00`);

  const { data: appointment, error } = await supabase
    .from("appointments")
    .insert({
      practice_id: context.practiceId,
      patient_id: patientId,
      provider_id: providerId,
      appointment_at: appointmentAt.toISOString(),
      duration_minutes: Number(compactString(formData.get("duration_minutes")) || 30),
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

  await supabase.from("appointment_status_events").insert({
    practice_id: context.practiceId,
    appointment_id: appointment.id,
    status: "scheduled",
    note: "Appointment created from scheduling workspace.",
    actor_user_id: context.userId,
  });

  revalidatePath("/appointments");
  revalidatePath("/dashboard");
}

export async function createEncounterAction(formData: FormData) {
  const supabase = await createClient();
  const context = await getStaffContext();

  const appointmentId = compactString(formData.get("appointment_id"));

  if (!appointmentId) {
    throw new Error("Select an appointment to create an encounter.");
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

  const encounterDate = new Date(appointment.appointment_at).toISOString().slice(0, 10);

  const { error } = await supabase.from("encounters").insert({
    practice_id: context.practiceId,
    appointment_id: appointment.id,
    patient_id: appointment.patient_id,
    provider_id: appointment.provider_id,
    encounter_number: buildReference("ENC"),
    status: "draft",
    encounter_date: encounterDate,
    encounter_note: compactString(formData.get("encounter_note")) || appointment.reason_for_visit || null,
    place_of_service: compactString(formData.get("place_of_service")) || "11",
  });

  if (error) {
    throw new Error(error.message);
  }

  await supabase
    .from("appointments")
    .update({ status: "completed" })
    .eq("id", appointment.id)
    .eq("practice_id", context.practiceId);

  await supabase.from("appointment_status_events").insert({
    practice_id: context.practiceId,
    appointment_id: appointment.id,
    status: "completed",
    note: "Encounter created from the completed visit.",
    actor_user_id: context.userId,
  });

  revalidatePath("/appointments");
  revalidatePath("/encounters");
  revalidatePath("/dashboard");
}
