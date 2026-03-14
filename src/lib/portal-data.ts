import { redirect } from "next/navigation";
import { getCurrentUserAccess } from "@/lib/auth-access";
import { createClient } from "@/lib/supabase/server";

type PortalContext = {
  userId: string;
  patientId: string;
  practiceId: string;
  patientName: string;
  patientEmail: string | null;
};

type PortalMetric = {
  label: string;
  value: string;
  change: string;
};

type PortalQueue = {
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
    maximumFractionDigits: 2,
  }).format(amount);
}

export async function getPortalContext(): Promise<PortalContext> {
  const access = await getCurrentUserAccess({ ensurePortalLink: true });

  if (!access) {
    redirect("/portal/login");
  }

  if (!access.hasPortalAccess) {
    redirect(access.hasStaffAccess ? "/dashboard" : "/portal/login");
  }

  const supabase = await createClient();
  const user = access.user;

  const ensured = await supabase.rpc("ensure_current_user_portal_context");

  if (ensured.error) {
    throw new Error(ensured.error.message);
  }

  const { data: portalAccount, error } = await supabase
    .from("patient_portal_accounts")
    .select("patient_id, practice_id, patients(first_name, last_name, email)")
    .eq("auth_user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!portalAccount) {
    throw new Error(
      "No patient portal account is linked to this login. Use a patient email that exists in SmartRCM.",
    );
  }

  const patient = firstRelation<{ first_name: string; last_name: string; email: string | null }>(
    portalAccount.patients,
  );

  return {
    userId: user.id,
    patientId: portalAccount.patient_id,
    practiceId: portalAccount.practice_id,
    patientName: patient ? `${patient.first_name} ${patient.last_name}` : user.email ?? "Portal patient",
    patientEmail: patient?.email ?? user.email ?? null,
  };
}

export async function getPortalPageData() {
  const supabase = await createClient();
  const context = await getPortalContext();

  const [{ data: ledger }, { data: statements }, { data: paymentPlans }] = await Promise.all([
    supabase
      .from("patient_ledgers")
      .select("balance_amount, insurance_balance_amount, patient_balance_amount, last_statement_at, last_payment_at")
      .eq("patient_id", context.patientId)
      .maybeSingle(),
    supabase
      .from("statements")
      .select("id, statement_number, status, statement_date, due_date, total_amount")
      .eq("patient_id", context.patientId)
      .order("statement_date", { ascending: false }),
    supabase
      .from("payment_plans")
      .select("id, monthly_amount, total_amount, term_months, status, next_due_date")
      .eq("patient_id", context.patientId)
      .order("created_at", { ascending: false }),
  ]);

  const metrics: PortalMetric[] = [
    {
      label: "Current balance",
      value: formatCurrency(Number(ledger?.patient_balance_amount ?? 0)),
      change: "Outstanding patient responsibility visible here",
    },
    {
      label: "Insurance balance",
      value: formatCurrency(Number(ledger?.insurance_balance_amount ?? 0)),
      change: "Amounts still pending from payer-side posting",
    },
    {
      label: "Open plans",
      value: String((paymentPlans ?? []).length),
      change: `${(statements ?? []).length} statements on file`,
    },
  ];

  const latestStatement = statements?.[0];
  const latestPlan = paymentPlans?.[0];

  const queues: PortalQueue[] = [
    {
      title: latestStatement
        ? `Statement ${latestStatement.statement_number}`
        : "No statement available",
      subtitle: latestStatement
        ? `Current statement is ${latestStatement.status} with a balance of ${formatCurrency(
            Number(latestStatement.total_amount ?? 0),
          )}.`
        : "New statements will appear here once the billing team issues one.",
      status: latestStatement?.status ?? "Waiting",
    },
    {
      title: latestPlan ? "Payment plan active" : "No payment plan yet",
      subtitle: latestPlan
        ? `Monthly amount ${formatCurrency(Number(latestPlan.monthly_amount ?? 0))} with next due date ${
            latestPlan.next_due_date ? new Date(latestPlan.next_due_date).toLocaleDateString() : "not set"
          }.`
        : "You can request installment support once a balance is issued.",
      status: latestPlan?.status ?? "Optional",
    },
    {
      title: "Portal payments",
      subtitle:
        Number(ledger?.patient_balance_amount ?? 0) > 0
          ? "You can pay the remaining patient balance directly from this portal."
          : "No patient balance is currently due.",
      status: Number(ledger?.patient_balance_amount ?? 0) > 0 ? "Pay now" : "Clear",
    },
  ];

  return {
    context,
    ledger,
    statements: statements ?? [],
    paymentPlans: paymentPlans ?? [],
    metrics,
    queues,
  };
}

export async function getPortalStatementsPageData() {
  const supabase = await createClient();
  const context = await getPortalContext();

  const { data: statements, error } = await supabase
    .from("statements")
    .select("id, statement_number, status, statement_date, due_date, total_amount")
    .eq("patient_id", context.patientId)
    .order("statement_date", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return {
    context,
    statements: statements ?? [],
  };
}

export async function getPortalPaymentsPageData() {
  const supabase = await createClient();
  const context = await getPortalContext();

  const [{ data: payments, error }, { data: ledger }, { data: statements }] = await Promise.all([
    supabase
      .from("payments")
      .select("id, source, payment_method, amount, reference_number, received_at, claim_id, claims(claim_number)")
      .eq("patient_id", context.patientId)
      .order("received_at", { ascending: false }),
    supabase
      .from("patient_ledgers")
      .select("patient_balance_amount")
      .eq("patient_id", context.patientId)
      .maybeSingle(),
    supabase
      .from("statements")
      .select("id, statement_number, status, total_amount, due_date")
      .eq("patient_id", context.patientId)
      .in("status", ["issued", "viewed", "overdue"])
      .order("statement_date", { ascending: false }),
  ]);

  if (error) {
    throw new Error(error.message);
  }

  return {
    context,
    payments: payments ?? [],
    ledger,
    openStatements: statements ?? [],
  };
}

export async function getPortalPaymentPlansPageData() {
  const supabase = await createClient();
  const context = await getPortalContext();

  const { data: plans, error } = await supabase
    .from("payment_plans")
    .select("id, monthly_amount, total_amount, term_months, status, next_due_date")
    .eq("patient_id", context.patientId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return {
    context,
    plans: plans ?? [],
  };
}
