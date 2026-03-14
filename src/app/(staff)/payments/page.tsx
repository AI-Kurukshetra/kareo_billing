import { ModulePage } from "@/components/module-page";
import { moduleMetrics } from "@/lib/app-shell";

export default function PaymentsPage() {
  return (
    <ModulePage
      eyebrow="Revenue posting"
      title="Payments, statements, and collections"
      description="Post payer remittances, reconcile patient balances, generate statements, and coordinate payment-plan or collections follow-up."
      metrics={moduleMetrics.payments}
      queues={[
        {
          title: "Unposted remittance batches",
          subtitle: "2 ERA files are staged for posting and allocation.",
          status: "Pending",
        },
        {
          title: "Statements to issue",
          subtitle: "6 patient balances crossed statement threshold after last posting cycle.",
          status: "Ready",
        },
        {
          title: "Collections follow-up",
          subtitle: "4 balances are approaching the next outreach date.",
          status: "Schedule",
        },
      ]}
      primaryAction={{ href: "/reports", label: "Open revenue reports" }}
    />
  );
}
