import { ModulePage } from "@/components/module-page";
import { moduleMetrics } from "@/lib/app-shell";

export default function PortalPaymentPlansPage() {
  return (
    <ModulePage
      eyebrow="Portal payment plans"
      title="Installment plans"
      description="Review proposed and active payment plans with clear due dates and monthly amounts."
      metrics={moduleMetrics.portal}
      queues={[
        {
          title: "Active proposal",
          subtitle: "A 2-month plan of $17.50 per month is currently proposed for review.",
          status: "Proposed",
        },
        {
          title: "Upcoming due date",
          subtitle: "The next draft due date is Apr 03 once the plan is accepted.",
          status: "Upcoming",
        },
        {
          title: "Need help?",
          subtitle: "Billing staff follow-up can be added here for patients who need manual support.",
          status: "Support",
        },
      ]}
      primaryAction={{ href: "/portal/documents", label: "View documents" }}
    />
  );
}
