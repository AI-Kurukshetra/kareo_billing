import { portalPayStatementAction } from "@/app/portal/actions";
import { ActionDisclosure } from "@/components/action-disclosure";
import { FormCard } from "@/components/form-card";
import { FormField, SelectField } from "@/components/form-field";
import { ModulePage } from "@/components/module-page";
import { getPortalStatementsPageData } from "@/lib/portal-data";

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default async function PortalStatementsPage() {
  const { context, statements } = await getPortalStatementsPageData();

  return (
    <ModulePage
      eyebrow="Portal statements"
      title={`${context.patientName}'s statements`}
      description="Review issued statements and pay them directly from the portal."
      metrics={[
        {
          label: "Statements",
          value: String(statements.length),
          change: "Issued directly from the billing workspace",
        },
        {
          label: "Open balances",
          value: String(statements.filter((statement) => statement.status !== "settled").length),
          change: "Payable from this portal",
        },
        {
          label: "Settled",
          value: String(statements.filter((statement) => statement.status === "settled").length),
          change: "Already fully paid",
        },
      ]}
      queues={statements.slice(0, 3).map((statement) => ({
        title: statement.statement_number,
        subtitle: `${formatCurrency(Number(statement.total_amount ?? 0))} due ${
          statement.due_date ? new Date(statement.due_date).toLocaleDateString() : "soon"
        }.`,
        status: statement.status,
      }))}
      primaryAction={{ href: "/portal/payments", label: "Review payments" }}
    >
      <section className="grid gap-6">
        {statements.map((statement) => (
          <ActionDisclosure
            key={statement.id}
            title={`Statement ${statement.statement_number}`}
            description={`${formatCurrency(Number(statement.total_amount ?? 0))} • ${statement.status}`}
          >
            <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
              <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-xl font-semibold tracking-tight">Statement details</h2>
                <ul className="mt-5 space-y-3 text-sm text-slate-700">
                  <li>Date issued: {new Date(statement.statement_date).toLocaleDateString()}</li>
                  <li>Due date: {statement.due_date ? new Date(statement.due_date).toLocaleDateString() : "No due date"}</li>
                  <li>Total amount: {formatCurrency(Number(statement.total_amount ?? 0))}</li>
                  <li>Status: {statement.status}</li>
                </ul>
              </article>

              {statement.status !== "settled" ? (
                <FormCard
                  title="Pay now"
                  description="Simulate a payment directly against this statement."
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
              ) : (
                <article className="rounded-[1.75rem] border border-emerald-200 bg-emerald-50 p-6 shadow-sm">
                  <h2 className="text-xl font-semibold tracking-tight text-emerald-800">Statement settled</h2>
                  <p className="mt-2 text-sm leading-6 text-emerald-700">
                    This statement is already marked as paid in full.
                  </p>
                </article>
              )}
            </div>
          </ActionDisclosure>
        ))}
      </section>
    </ModulePage>
  );
}
