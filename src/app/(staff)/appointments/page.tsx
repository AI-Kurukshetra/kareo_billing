import { ModulePage } from "@/components/module-page";
import { moduleMetrics } from "@/lib/app-shell";

export default function AppointmentsPage() {
  return (
    <ModulePage
      eyebrow="Scheduling"
      title="Appointments and intake readiness"
      description="Coordinate visit schedules, eligibility checks, and pre-bill workflow readiness. This module will drive the internal scheduler and conversion into encounters."
      metrics={moduleMetrics.appointments}
      queues={[
        {
          title: "Eligibility to verify",
          subtitle: "7 scheduled visits still need simulated coverage confirmation and copay review.",
          status: "Pending",
        },
        {
          title: "Check-ins opening soon",
          subtitle: "3 visits start within the next hour and need front-desk completion.",
          status: "Today",
        },
        {
          title: "No-show watchlist",
          subtitle: "2 patients have repeated missed visits and should receive reminder outreach.",
          status: "Monitor",
        },
      ]}
      primaryAction={{ href: "/encounters", label: "Open encounter queue" }}
    />
  );
}
