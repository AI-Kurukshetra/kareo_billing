import { ModulePage } from "@/components/module-page";
import { moduleMetrics } from "@/lib/app-shell";

export default function PortalPaymentsPage() {
  return (
    <ModulePage
      eyebrow="Portal payments"
      title="Payments and activity"
      description="Track payment activity and submit payment intent without requiring a live payment processor in this first version."
      metrics={moduleMetrics.portal}
      queues={[
        {
          title: "Recent activity",
          subtitle: "Recent patient and payer postings will be summarized here once payment history is wired.",
          status: "Timeline",
        },
        {
          title: "Manual payment intent",
          subtitle: "Patients will be able to signal payment intent for staff-assisted posting.",
          status: "Planned",
        },
        {
          title: "Balance reminder",
          subtitle: "Current responsibility remains visible until statements are settled.",
          status: "Open",
        },
      ]}
      primaryAction={{ href: "/portal/payment-plans", label: "View payment plans" }}
    />
  );
}
