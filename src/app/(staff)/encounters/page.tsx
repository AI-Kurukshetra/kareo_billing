import { ModulePage } from "@/components/module-page";
import { moduleMetrics } from "@/lib/app-shell";

export default function EncountersPage() {
  return (
    <ModulePage
      eyebrow="Coding workspace"
      title="Encounters and coding review"
      description="Turn completed visits into billable encounters, attach ICD and CPT data, and review AI coding suggestions before claims are generated."
      metrics={moduleMetrics.encounters}
      queues={[
        {
          title: "Ready for coder review",
          subtitle: "11 encounters have signed documentation and can move into coding review.",
          status: "Queue",
        },
        {
          title: "Modifier conflicts",
          subtitle: "3 encounters contain code combinations that need manual validation.",
          status: "Blocked",
        },
        {
          title: "AI suggestions pending approval",
          subtitle: "8 encounters have structured coding recommendations waiting for staff action.",
          status: "Review",
        },
      ]}
      primaryAction={{ href: "/claims", label: "Generate claims" }}
    />
  );
}
