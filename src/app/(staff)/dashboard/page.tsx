import { ModulePage } from "@/components/module-page";
import { dashboardMetrics, dashboardQueues } from "@/lib/app-shell";

export default function DashboardPage() {
  return (
    <ModulePage
      eyebrow="Command center"
      title="Revenue cycle dashboard"
      description="Track claim quality, denials, patient balances, and payment posting from one operating view. This dashboard is now the anchor shell for the rest of the SmartRCM build."
      metrics={dashboardMetrics}
      queues={dashboardQueues}
      primaryAction={{ href: "/claims", label: "Open claims queue" }}
    />
  );
}
