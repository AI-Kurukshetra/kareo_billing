import { ModulePage } from "@/components/module-page";
import { moduleMetrics } from "@/lib/app-shell";

export default function PatientsPage() {
  return (
    <ModulePage
      eyebrow="Patient intake"
      title="Patients and demographics"
      description="Manage demographic intake, contact details, guarantors, and insurance coverage. This page will become the source of truth for patient registration and front-desk billing readiness."
      metrics={moduleMetrics.patients}
      queues={[
        {
          title: "Insurance cards pending review",
          subtitle: "6 patient records still need member ID or subscriber verification.",
          status: "Action needed",
        },
        {
          title: "Portal invitations to send",
          subtitle: "4 newly registered patients are ready for portal access.",
          status: "Ready",
        },
        {
          title: "Demographic mismatches",
          subtitle: "2 registrations need DOB and guarantor verification before claim creation.",
          status: "Review",
        },
      ]}
      primaryAction={{ href: "/appointments", label: "Schedule patient visit" }}
    />
  );
}
