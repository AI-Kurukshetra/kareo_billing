import { ModulePage } from "@/components/module-page";
import { moduleMetrics } from "@/lib/app-shell";

export default function SettingsPage() {
  return (
    <ModulePage
      eyebrow="Operations control"
      title="Practice settings and automation"
      description="Manage users, providers, contracts, workflow rules, exports, and future payer configuration from one administrative surface."
      metrics={moduleMetrics.settings}
      queues={[
        {
          title: "Role assignments to configure",
          subtitle: "3 staff accounts need final permission mapping for launch.",
          status: "Admin",
        },
        {
          title: "Workflow rules to enable",
          subtitle: "2 denial follow-up rules and 1 statement aging rule are ready for activation.",
          status: "Review",
        },
        {
          title: "Provider identifiers missing",
          subtitle: "2 providers still need full payer identifier setup for claim routing.",
          status: "Action needed",
        },
      ]}
      primaryAction={{ href: "/dashboard", label: "Back to dashboard" }}
    />
  );
}
