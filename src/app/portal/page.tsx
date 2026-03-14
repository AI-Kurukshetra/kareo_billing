import { ModulePage } from "@/components/module-page";
import { moduleMetrics } from "@/lib/app-shell";

export default function PortalPage() {
  return (
    <ModulePage
      eyebrow="Patient portal"
      title="Billing overview"
      description="A calm, patient-facing view of balances, statements, documents, and payment-plan actions without exposing staff-only operational data."
      metrics={moduleMetrics.portal}
      queues={[
        {
          title: "Latest statement",
          subtitle: "Statement STM-1001 is available with a due date of Apr 03.",
          status: "View",
        },
        {
          title: "Plan review",
          subtitle: "One proposed 2-month payment plan is awaiting confirmation.",
          status: "Review",
        },
        {
          title: "Shared documents",
          subtitle: "Portal-safe billing documents and attachments are available here.",
          status: "Available",
        },
      ]}
      primaryAction={{ href: "/portal/statements", label: "View statements" }}
    />
  );
}
