import { redirect } from "next/navigation";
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
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const currentUser = user;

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
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error(profileError.message);
  }

  const practiceName =
    firstRelation<{ name: string }>(membership.practices)?.name ?? "SmartRCM Practice";

  return {
    userId: user.id,
    fullName: profile?.full_name ?? currentUser.email ?? "SmartRCM User",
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

  const [{ data: patients, error }, { data: providers }, { data: payers }, { data: payerPlans }] =
    await Promise.all([
      supabase
        .from("patients")
        .select(
          "id, medical_record_number, first_name, last_name, email, phone, preferred_language, billing_status, patient_since, patient_contacts(city, state), patient_insurances(member_id, coverage_rank, active)",
        )
        .eq("practice_id", context.practiceId)
        .order("created_at", { ascending: false }),
      supabase
        .from("providers")
        .select("id, first_name, last_name")
        .eq("practice_id", context.practiceId)
        .order("first_name"),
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
    providers: providers ?? [],
    payers: payers ?? [],
    payerPlans: payerPlans ?? [],
  };
}

export async function getAppointmentsPageData() {
  const supabase = await createClient();
  const context = await getStaffContext();

  const [{ data: appointments, error }, { data: patients }, { data: providers }] = await Promise.all([
    supabase
      .from("appointments")
      .select(
        "id, appointment_at, duration_minutes, reason_for_visit, location, status, patients(first_name, last_name, medical_record_number), providers(first_name, last_name, provider_type)",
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
  ]);

  if (error) {
    throw new Error(error.message);
  }

  return {
    context,
    appointments: appointments ?? [],
    patients: patients ?? [],
    providers: providers ?? [],
  };
}

export async function getEncountersPageData() {
  const supabase = await createClient();
  const context = await getStaffContext();

  const [{ data: encounters, error }, { data: sourceAppointments }] = await Promise.all([
    supabase
      .from("encounters")
      .select(
        "id, encounter_number, encounter_date, status, encounter_note, patients(first_name, last_name), providers(first_name, last_name), appointments(reason_for_visit, appointment_at)",
      )
      .eq("practice_id", context.practiceId)
      .order("encounter_date", { ascending: false }),
    supabase
      .from("appointments")
      .select("id, appointment_at, reason_for_visit, status, patients(first_name, last_name), providers(first_name, last_name)")
      .eq("practice_id", context.practiceId)
      .in("status", ["scheduled", "checked_in", "completed"])
      .order("appointment_at", { ascending: true }),
  ]);

  if (error) {
    throw new Error(error.message);
  }

  return {
    context,
    encounters: encounters ?? [],
    sourceAppointments: sourceAppointments ?? [],
  };
}
