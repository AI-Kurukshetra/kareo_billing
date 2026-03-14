import { ModulePage } from "@/components/module-page";
import { moduleMetrics } from "@/lib/app-shell";

export default function ReportsPage() {
  return (
    <ModulePage
      eyebrow="Analytics"
      title="Reporting and revenue analytics"
      description="Monitor collections, denial rates, aging, and cash-flow drivers. This module will become the executive and billing-manager reporting surface for SmartRCM."
      metrics={moduleMetrics.reports}
      queues={[
        {
          title: "Revenue leakage review",
          subtitle: "Top unresolved denial categories and low-performing payer patterns are ready for analysis.",
          status: "Analyze",
        },
        {
          title: "A/R aging watchlist",
          subtitle: "Claims over 45 days without adjudication need follow-up.",
          status: "Escalate",
        },
        {
          title: "Accounting export prep",
          subtitle: "Next CSV export window opens after payments are posted.",
          status: "Upcoming",
        },
      ]}
      primaryAction={{ href: "/settings", label: "Open settings" }}
    />
  );
}
