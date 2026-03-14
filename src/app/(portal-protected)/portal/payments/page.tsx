import { portalPayStatementAction } from "@/app/portal/actions";
import { DataTableCard } from "@/components/data-table-card";
import { FormCard } from "@/components/form-card";
import { FormField, SelectField } from "@/components/form-field";
import { ModulePage } from "@/components/module-page";
import { getPortalPaymentsPageData } from "@/lib/portal-data";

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

export default async function PortalPaymentsPage() {
  const { context, payments, ledger, openStatements } = await getPortalPaymentsPageData();
  const targetStatement = openStatements[0];

  return (
    <ModulePage
      eyebrow="Portal payments"
      title={`${context.patientName}'s payments`}
      description="Review payment activity and pay the current balance from a single patient-facing form."
      metrics={[
        {
          label: "Patient balance",
          value: formatCurrency(Number(ledger?.patient_balance_amount ?? 0)),
          change: "Auto-refreshed after each posted payment",
        },
        {
          label: "Payments posted",
          value: String(payments.length),
          change: "Includes patient self-payments",
        },
        {
          label: "Open statement",
          value: targetStatement?.statement_number ?? "None",
          change: targetStatement ? targetStatement.status : "No statement due",
        },
      ]}
      queues={[
        {
          title: targetStatement ? `Pay ${targetStatement.statement_number}` : "No statement due",
          subtitle: targetStatement
            ? `${formatCurrency(Number(targetStatement.total_amount ?? 0))} is available to pay now.`
            : "No portal payment is needed at this time.",
          status: targetStatement?.status ?? "Clear",
        },
        {
          title: "Recent payments",
          subtitle: `${payments.length} payments are already recorded on this account.`,
          status: "History",
        },
        {
          title: "Balance sync",
          subtitle: "Payments here update the patient ledger and linked claims immediately.",
          status: "Live",
        },
      ]}
      primaryAction={{ href: "/portal/payment-plans", label: "View payment plans" }}
    >
      <section className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <FormCard
          title="Pay remaining amount now"
          description="Quick-pay flow for the current statement without a live gateway."
          action={portalPayStatementAction}
          submitLabel="Pay now"
        >
          <input type="hidden" name="statement_id" value={targetStatement?.id ?? ""} />
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              label="Amount"
              name="amount"
              type="number"
              min={0.01}
              step="0.01"
              defaultValue={String(Number(ledger?.patient_balance_amount ?? 0).toFixed(2))}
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

        <DataTableCard
          title="Payment activity"
          subtitle="Recorded patient and payer payments that affect this account."
          headers={["Date", "Claim", "Source", "Method", "Amount", "Reference"]}
          rows={payments.map((payment) => {
            const claim = firstRelation<{ claim_number: string }>(payment.claims);

            return [
              new Date(payment.received_at).toLocaleDateString(),
              claim?.claim_number ?? "No claim",
              payment.source,
              payment.payment_method.replaceAll("_", " "),
              formatCurrency(Number(payment.amount ?? 0)),
              payment.reference_number ?? "None",
            ];
          })}
        />
      </section>
    </ModulePage>
  );
}
