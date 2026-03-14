import { ModulePage } from "@/components/module-page";
import { moduleMetrics } from "@/lib/app-shell";

export default function DenialsPage() {
  return (
    <ModulePage
      eyebrow="Recovery"
      title="Denial management"
      description="Work denied claims through investigation, correction, appeal preparation, and resubmission using queue-first workflows and AI-supported next-step guidance."
      metrics={moduleMetrics.denials}
      queues={[
        {
          title: "CO-16 documentation denials",
          subtitle: "3 records need encounter note attachment and resubmission prep.",
          status: "Due soon",
        },
        {
          title: "Appeal-ready denials",
          subtitle: "3 denials have all supporting artifacts and can be sent back.",
          status: "Ready",
        },
        {
          title: "Unassigned denials",
          subtitle: "2 new denials arrived from simulated payer processing and need ownership.",
          status: "Assign",
        },
      ]}
      primaryAction={{ href: "/payments", label: "Review payment posting" }}
    />
  );
}
