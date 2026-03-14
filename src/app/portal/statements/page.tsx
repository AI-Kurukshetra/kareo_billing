import { ModulePage } from "@/components/module-page";
import { moduleMetrics } from "@/lib/app-shell";

export default function PortalStatementsPage() {
  return (
    <ModulePage
      eyebrow="Portal statements"
      title="Statements and balances"
      description="Review issued statements, due dates, and outstanding patient responsibility in a patient-friendly format."
      metrics={moduleMetrics.portal}
      queues={[
        {
          title: "Current statement",
          subtitle: "STM-1001 for $35.00 is currently issued and due Apr 03.",
          status: "Current",
        },
        {
          title: "Past statements",
          subtitle: "Older billing history will appear here as the statement module is connected to live data.",
          status: "History",
        },
        {
          title: "Questions for staff",
          subtitle: "Portal requests can be routed to the billing team from this view later.",
          status: "Coming soon",
        },
      ]}
      primaryAction={{ href: "/portal/payments", label: "Review payments" }}
    />
  );
}
