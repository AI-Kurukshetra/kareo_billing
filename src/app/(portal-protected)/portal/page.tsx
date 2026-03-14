import { portalPayStatementAction } from "@/app/portal/actions";
import { ActionDisclosure } from "@/components/action-disclosure";
import { DataTableCard } from "@/components/data-table-card";
import { FormCard } from "@/components/form-card";
import { FormField, SelectField } from "@/components/form-field";
import { ModulePage } from "@/components/module-page";
import { getPortalPageData } from "@/lib/portal-data";

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default async function PortalPage() {
  const { context, ledger, statements, paymentPlans, metrics, queues } = await getPortalPageData();
  const openStatement = statements.find((statement) => ["issued", "viewed", "overdue"].includes(statement.status));

  return (
    <ModulePage
      eyebrow="Patient portal"
      title={`Billing overview for ${context.patientName}`}
      description="Review balances, statements, and installment plans in one patient-friendly billing experience."
      metrics={metrics}
      queues={queues}
      primaryAction={{ href: "/portal/statements", label: "View statements" }}
    >
      <section className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <FormCard
          title="Pay remaining amount now"
          description="Record a payment and refresh the balance, statement, and claim history from one action."
          action={portalPayStatementAction}
          submitLabel="Pay now"
        >
          <input type="hidden" name="statement_id" value={openStatement?.id ?? ""} />
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              label="Payment amount"
              name="amount"
              type="number"
              min={0.01}
              step="0.01"
              defaultValue={String(Number(ledger?.patient_balance_amount ?? 0).toFixed(2))}
            />
            <SelectField
              label="Payment method"
              name="payment_method"
              required
              defaultValue="card_manual"
              options={[
                { value: "card_manual", label: "Card" },
                { value: "ach_manual", label: "Bank transfer" },
                { value: "check", label: "Check" },
              ]}
            />
            <FormField label="Reference number" name="reference_number" placeholder="Optional reference" />
          </div>
          <p className="text-sm leading-6 text-slate-500">
            {openStatement
              ? `Paying against statement ${openStatement.statement_number}.`
              : "No open statement is available for payment yet."}
          </p>
        </FormCard>

        <DataTableCard
          title="Balance snapshot"
          subtitle="Live finance summary for this portal account."
          headers={["Type", "Amount", "Last activity"]}
          rows={[
            [
              "Patient responsibility",
              formatCurrency(Number(ledger?.patient_balance_amount ?? 0)),
              ledger?.last_payment_at ? new Date(ledger.last_payment_at).toLocaleString() : "No payment yet",
            ],
            [
              "Insurance balance",
              formatCurrency(Number(ledger?.insurance_balance_amount ?? 0)),
              ledger?.last_statement_at ? new Date(ledger.last_statement_at).toLocaleString() : "No statement yet",
            ],
            ["Total balance", formatCurrency(Number(ledger?.balance_amount ?? 0)), "Auto-calculated"],
          ]}
        />
      </section>

      <section className="grid gap-6">
        {(statements.length > 0 ? statements.slice(0, 3) : [null]).map((statement, index) =>
          statement ? (
            <ActionDisclosure
              key={statement.id}
              title={`Statement ${statement.statement_number}`}
              description={`${formatCurrency(Number(statement.total_amount ?? 0))} • ${statement.status} • due ${
                statement.due_date ? new Date(statement.due_date).toLocaleDateString() : "not set"
              }`}
            >
              <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
                <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-xl font-semibold tracking-tight">Statement summary</h2>
                  <ul className="mt-5 space-y-3 text-sm text-slate-700">
                    <li>Date issued: {new Date(statement.statement_date).toLocaleDateString()}</li>
                    <li>Due date: {statement.due_date ? new Date(statement.due_date).toLocaleDateString() : "No due date"}</li>
                    <li>Total amount: {formatCurrency(Number(statement.total_amount ?? 0))}</li>
                    <li>Status: {statement.status}</li>
                  </ul>
                </article>

                <FormCard
                  title="Pay this statement"
                  description="Record a self-payment directly from the portal."
                  action={portalPayStatementAction}
                  submitLabel="Pay statement"
                >
                  <input type="hidden" name="statement_id" value={statement.id} />
                  <div className="grid gap-4 md:grid-cols-2">
                    <FormField
                      label="Amount"
                      name="amount"
                      type="number"
                      min={0.01}
                      step="0.01"
                      defaultValue={String(Number(statement.total_amount ?? 0).toFixed(2))}
                    />
                    <SelectField
                      label="Method"
                      name="payment_method"
                      required
                      defaultValue="card_manual"
                      options={[
                        { value: "card_manual", label: "Card" },
                        { value: "ach_manual", label: "Bank transfer" },
                        { value: "check", label: "Check" },
                      ]}
                    />
                    <FormField label="Reference" name="reference_number" placeholder="Optional reference" />
                  </div>
                </FormCard>
              </div>
            </ActionDisclosure>
          ) : (
            <article
              key={`no-statement-${index}`}
              className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h2 className="text-xl font-semibold tracking-tight">No statements yet</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                The billing team has not issued a statement for this account yet.
              </p>
            </article>
          ),
        )}
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <DataTableCard
          title="Statements"
          subtitle="Recent statements for this account."
          headers={["Statement", "Date", "Due", "Amount", "Status"]}
          rows={statements.map((statement) => [
            statement.statement_number,
            new Date(statement.statement_date).toLocaleDateString(),
            statement.due_date ? new Date(statement.due_date).toLocaleDateString() : "No due date",
            formatCurrency(Number(statement.total_amount ?? 0)),
            statement.status,
          ])}
        />

        <DataTableCard
          title="Payment plans"
          subtitle="Installment arrangements for the current balance."
          headers={["Monthly", "Total", "Term", "Next due", "Status"]}
          rows={paymentPlans.map((plan) => [
            formatCurrency(Number(plan.monthly_amount ?? 0)),
            formatCurrency(Number(plan.total_amount ?? 0)),
            `${plan.term_months} months`,
            plan.next_due_date ? new Date(plan.next_due_date).toLocaleDateString() : "Not set",
            plan.status,
          ])}
        />
      </section>
    </ModulePage>
  );
}
