import {
  createPaymentPlanAction,
  generateStatementAction,
  openCollectionCaseAction,
  postPaymentAction,
} from "@/app/(staff)/actions";
import { ActionDisclosure } from "@/components/action-disclosure";
import { DataTableCard } from "@/components/data-table-card";
import { FormCard } from "@/components/form-card";
import { FormField, SelectField } from "@/components/form-field";
import { ModulePage } from "@/components/module-page";
import { getPaymentsPageData } from "@/lib/staff-data";

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? value[0] ?? null : value;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

export default async function PaymentsPage() {
  const { payments, claimOptions, ledgers, statements, paymentPlans, collectionCases } =
    await getPaymentsPageData();

  const totalPatientBalance = ledgers.reduce(
    (total, ledger) => total + Number(ledger.patient_balance_amount ?? 0),
    0,
  );

  const metrics = [
    {
      label: "Posted payments",
      value: String(payments.length),
      change: `${payments.filter((payment) => payment.source === "payer").length} payer and ${
        payments.filter((payment) => payment.source === "patient").length
      } patient payments`,
    },
    {
      label: "Patient A/R",
      value: formatCurrency(totalPatientBalance),
      change: `${statements.length} statements already issued`,
    },
    {
      label: "Active collections",
      value: String(collectionCases.filter((item) => ["new", "active", "on_hold"].includes(item.stage)).length),
      change: `${paymentPlans.length} payment plans currently on file`,
    },
  ];

  const queues = [
    {
      title: "Payments to post",
      subtitle: `${claimOptions.length} claims are available for payment allocation from this screen.`,
      status: "Post now",
    },
    {
      title: "Statement candidates",
      subtitle: `${ledgers.filter((ledger) => Number(ledger.patient_balance_amount ?? 0) > 0).length} patients still have patient balances that can be issued as statements.`,
      status: "Issue",
    },
    {
      title: "Collections watch",
      subtitle: `${collectionCases.length} collection cases have been opened from patient finance follow-up.`,
      status: "Track",
    },
  ];

  return (
    <ModulePage
      eyebrow="Revenue posting"
      title="Payments, statements, and collections"
      description="Post payments with minimal entry, auto-allocate them to claims, and move directly into statements, payment plans, or collections."
      metrics={metrics}
      queues={queues}
      primaryAction={{ href: "/reports", label: "Open revenue reports" }}
    >
      <section className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <FormCard
          title="Post payment"
          description="Select a claim, choose payer or patient, and SmartRCM will auto-allocate the payment and refresh the patient ledger."
          action={postPaymentAction}
          submitLabel="Post payment"
          resetOnSuccess
        >
          <div className="grid gap-4 md:grid-cols-2">
            <SelectField
              label="Claim"
              name="claim_id"
              required
              options={claimOptions.map((claim) => {
                const patient = firstRelation<{ first_name: string; last_name: string }>(claim.patients);

                return {
                  value: claim.id,
                  label: `${claim.claim_number} • ${patient ? `${patient.first_name} ${patient.last_name}` : "Patient"} • ${claim.status.replaceAll("_", " ")}`,
                };
              })}
            />
            <SelectField
              label="Source"
              name="source"
              required
              defaultValue="payer"
              options={[
                { value: "payer", label: "Payer payment" },
                { value: "patient", label: "Patient payment" },
              ]}
            />
            <SelectField
              label="Payment method"
              name="payment_method"
              required
              defaultValue="ach_manual"
              options={[
                { value: "ach_manual", label: "ACH manual" },
                { value: "card_manual", label: "Card manual" },
                { value: "check", label: "Check" },
                { value: "cash", label: "Cash" },
                { value: "adjustment_only", label: "Adjustment only" },
              ]}
            />
            <FormField label="Amount" name="amount" type="number" min={0.01} step="0.01" required />
            <FormField label="Reference number" name="reference_number" placeholder="CHK-1001 or EFT-2209" />
            <FormField label="Received date" name="received_date" type="date" />
          </div>
          <p className="text-sm leading-6 text-slate-500">
            Payer payments automatically create a remittance row. The system then updates the
            claim status and patient ledger.
          </p>
        </FormCard>

        <DataTableCard
          title="Recent payments"
          subtitle="Latest posted payments and their linked claims."
          headers={["Claim", "Patient", "Source", "Method", "Amount", "Received"]}
          rows={payments.map((payment) => {
            const claim = firstRelation<{ claim_number: string }>(payment.claims);
            const patient = firstRelation<{ first_name: string; last_name: string }>(payment.patients);

            return [
              claim?.claim_number ?? "No claim",
              patient ? `${patient.first_name} ${patient.last_name}` : "Unknown patient",
              payment.source,
              payment.payment_method.replaceAll("_", " "),
              formatCurrency(Number(payment.amount ?? 0)),
              new Date(payment.received_at).toLocaleDateString(),
            ];
          })}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <DataTableCard
          title="Statements"
          subtitle="Issued and draft patient statements."
          headers={["Statement", "Patient", "Date", "Due", "Amount", "Status"]}
          rows={statements.map((statement) => {
            const patient = firstRelation<{ first_name: string; last_name: string }>(statement.patients);

            return [
              statement.statement_number,
              patient ? `${patient.first_name} ${patient.last_name}` : "Unknown patient",
              new Date(statement.statement_date).toLocaleDateString(),
              statement.due_date ? new Date(statement.due_date).toLocaleDateString() : "No due date",
              formatCurrency(Number(statement.total_amount ?? 0)),
              statement.status,
            ];
          })}
        />

        <DataTableCard
          title="Payment plans"
          subtitle="Current patient installment arrangements."
          headers={["Patient", "Monthly", "Total", "Term", "Next due", "Status"]}
          rows={paymentPlans.map((plan) => {
            const patient = firstRelation<{ first_name: string; last_name: string }>(plan.patients);

            return [
              patient ? `${patient.first_name} ${patient.last_name}` : "Unknown patient",
              formatCurrency(Number(plan.monthly_amount ?? 0)),
              formatCurrency(Number(plan.total_amount ?? 0)),
              `${plan.term_months} months`,
              plan.next_due_date ? new Date(plan.next_due_date).toLocaleDateString() : "Not set",
              plan.status,
            ];
          })}
        />

        <DataTableCard
          title="Collections"
          subtitle="Open and tracked collection cases."
          headers={["Patient", "Stage", "Balance", "Next follow-up"]}
          rows={collectionCases.map((item) => {
            const patient = firstRelation<{ first_name: string; last_name: string }>(item.patients);

            return [
              patient ? `${patient.first_name} ${patient.last_name}` : "Unknown patient",
              item.stage,
              formatCurrency(Number(item.balance_amount ?? 0)),
              item.next_follow_up_on
                ? new Date(item.next_follow_up_on).toLocaleDateString()
                : "Not scheduled",
            ];
          })}
        />
      </section>

      <section className="grid gap-6">
        {ledgers
          .filter((ledger) => Number(ledger.balance_amount ?? 0) > 0)
          .slice(0, 4)
          .map((ledger) => {
            const patient = firstRelation<{ first_name: string; last_name: string }>(ledger.patients);
            const latestStatement = firstRelation<{
              id: string;
              statement_number: string;
              status: string;
              due_date: string | null;
            }>(ledger.statements);
            const latestPlan = firstRelation<{
              id: string;
              monthly_amount: number;
              status: string;
              next_due_date: string | null;
            }>(ledger.payment_plans);
            const openCollection = firstRelation<{
              id: string;
              stage: string;
              next_follow_up_on: string | null;
            }>(ledger.collection_cases);

            return (
              <ActionDisclosure
                key={ledger.id}
                title={`Finance actions for ${patient ? `${patient.first_name} ${patient.last_name}` : "patient"}`}
                description={`${formatCurrency(Number(ledger.balance_amount ?? 0))} total balance • ${formatCurrency(
                  Number(ledger.patient_balance_amount ?? 0),
                )} patient • ${formatCurrency(Number(ledger.insurance_balance_amount ?? 0))} insurance`}
              >
                <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-xl font-semibold tracking-tight">Finance snapshot</h2>
                  <div className="mt-5 grid gap-4 md:grid-cols-3 text-sm text-slate-700">
                    <div className="rounded-2xl bg-slate-50 px-4 py-3">
                      <p className="font-semibold text-slate-950">Latest statement</p>
                      <p className="mt-2">
                        {latestStatement
                          ? `${latestStatement.statement_number} • ${latestStatement.status}`
                          : "No statement yet"}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 px-4 py-3">
                      <p className="font-semibold text-slate-950">Payment plan</p>
                      <p className="mt-2">
                        {latestPlan
                          ? `${formatCurrency(Number(latestPlan.monthly_amount ?? 0))}/mo • ${latestPlan.status}`
                          : "No plan yet"}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 px-4 py-3">
                      <p className="font-semibold text-slate-950">Collections</p>
                      <p className="mt-2">
                        {openCollection
                          ? `${openCollection.stage} • ${
                              openCollection.next_follow_up_on
                                ? new Date(openCollection.next_follow_up_on).toLocaleDateString()
                                : "No follow-up date"
                            }`
                          : "No case open"}
                      </p>
                    </div>
                  </div>
                </article>

                <div className="grid gap-6 xl:grid-cols-3">
                  <FormCard
                    title="Generate statement"
                    description="Issue a patient statement from the current patient balance."
                    action={generateStatementAction}
                    submitLabel="Generate statement"
                  >
                    <input type="hidden" name="patient_id" value={ledger.patient_id} />
                    <p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                      Current patient balance: {formatCurrency(Number(ledger.patient_balance_amount ?? 0))}
                    </p>
                  </FormCard>

                  <FormCard
                    title="Create payment plan"
                    description="Turn the patient balance into a lightweight installment plan."
                    action={createPaymentPlanAction}
                    submitLabel="Create plan"
                  >
                    <input type="hidden" name="patient_id" value={ledger.patient_id} />
                    <input type="hidden" name="statement_id" value={latestStatement?.id ?? ""} />
                    <FormField
                      label="Monthly amount"
                      name="monthly_amount"
                      type="number"
                      min={0.01}
                      step="0.01"
                      defaultValue={
                        Number(ledger.patient_balance_amount ?? 0) > 0
                          ? String(Math.max(Number(ledger.patient_balance_amount ?? 0) / 3, 1).toFixed(2))
                          : ""
                      }
                    />
                    <FormField
                      label="Term months"
                      name="term_months"
                      type="number"
                      min={1}
                      defaultValue="3"
                    />
                  </FormCard>

                  <FormCard
                    title="Open collection case"
                    description="Escalate the balance into collections follow-up with one action."
                    action={openCollectionCaseAction}
                    submitLabel="Open collections"
                  >
                    <input type="hidden" name="patient_id" value={ledger.patient_id} />
                    <input type="hidden" name="statement_id" value={latestStatement?.id ?? ""} />
                    <FormField
                      label="Note"
                      name="note"
                      placeholder="Patient balance overdue after statement issuance."
                    />
                  </FormCard>
                </div>
              </ActionDisclosure>
            );
          })}
      </section>
    </ModulePage>
  );
}
