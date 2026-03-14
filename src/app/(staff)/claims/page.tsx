import { ModulePage } from "@/components/module-page";
import { moduleMetrics } from "@/lib/app-shell";

export default function ClaimsPage() {
  return (
    <ModulePage
      eyebrow="Claims pipeline"
      title="Claims generation and submission"
      description="Build claims from encounters, validate claim lines, run denial prediction, and push batches through the simulated clearinghouse flow."
      metrics={moduleMetrics.claims}
      queues={[
        {
          title: "Draft claims with missing fields",
          subtitle: "5 claims need subscriber or modifier data before submission.",
          status: "Review",
        },
        {
          title: "Pre-submission AI review",
          subtitle: "4 claims have high denial-risk scores and need staff correction.",
          status: "High risk",
        },
        {
          title: "Submitted batches",
          subtitle: "3 claim batches are in simulated clearinghouse processing.",
          status: "In process",
        },
      ]}
      primaryAction={{ href: "/denials", label: "Open denial queue" }}
    />
  );
}
