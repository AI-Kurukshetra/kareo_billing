import { DataTableCard } from "@/components/data-table-card";
import { ModulePage } from "@/components/module-page";
import { getPortalPaymentPlansPageData } from "@/lib/portal-data";

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default async function PortalPaymentPlansPage() {
  const { context, plans } = await getPortalPaymentPlansPageData();

  return (
    <ModulePage
      eyebrow="Portal payment plans"
      title={`${context.patientName}'s payment plans`}
      description="Track installment agreements created by the billing team."
      metrics={[
        {
          label: "Open plans",
          value: String(plans.length),
          change: "Visible for the current patient account",
        },
        {
          label: "Active",
          value: String(plans.filter((plan) => plan.status === "active").length),
          change: "Ready for monthly follow-up",
        },
        {
          label: "On hold",
          value: String(plans.filter((plan) => plan.status === "on_hold").length),
          change: "Needs staff review",
        },
      ]}
      queues={plans.slice(0, 3).map((plan) => ({
        title: `${formatCurrency(Number(plan.monthly_amount ?? 0))} per month`,
        subtitle: `${plan.term_months} month term with next due date ${
          plan.next_due_date ? new Date(plan.next_due_date).toLocaleDateString() : "not set"
        }.`,
        status: plan.status,
      }))}
      primaryAction={{ href: "/portal", label: "Back to overview" }}
    >
      <section className="grid gap-6">
        <DataTableCard
          title="Plan details"
          subtitle="Installment arrangements currently tied to this portal account."
          headers={["Monthly", "Total", "Term", "Next due", "Status"]}
          rows={plans.map((plan) => [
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
