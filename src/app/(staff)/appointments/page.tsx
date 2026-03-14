import {
  createAppointmentAction,
  deleteAppointmentAction,
  runEligibilityCheckAction,
  updateAppointmentAction,
  updateAppointmentStatusAction,
} from "@/app/(staff)/actions";
import { AppointmentCalendarWorkspace } from "@/components/appointments-workspace";
import { ModulePage } from "@/components/module-page";
import { getAppointmentsPageData } from "@/lib/staff-data";

export default async function AppointmentsPage() {
  const { appointments, patients, providers } = await getAppointmentsPageData();
  const verifiedAppointments = appointments.filter((appointment) =>
    ["eligible", "eligible_with_warning"].includes(
      appointment.latest_eligibility_check?.coverage_status ?? "",
    ),
  );
  const reviewNeededAppointments = appointments.filter((appointment) =>
    !appointment.latest_eligibility_check ||
    ["inactive", "review_required"].includes(appointment.latest_eligibility_check.coverage_status),
  );

  const metrics = [
    { label: "Scheduled visits", value: String(appointments.length), change: "Loaded from live appointment rows" },
    {
      label: "Eligibility cleared",
      value: String(verifiedAppointments.length),
      change: "Appointments with verified coverage on file",
    },
    {
      label: "Needs eligibility review",
      value: String(reviewNeededAppointments.length),
      change: "Appointments that still need insurance validation",
    },
  ];

  const queues = [
    {
      title: "Upcoming bookings",
      subtitle: `${appointments.slice(0, 3).map((appointment) => appointment.reason_for_visit ?? "Visit").join(", ") || "No upcoming bookings"} are next on the schedule.`,
      status: "Today",
    },
    {
      title: "Eligibility queue",
      subtitle: `${reviewNeededAppointments.length} visits still need coverage verification or front-desk review.`,
      status: "Pending",
    },
    {
      title: "Completed visits",
      subtitle: `${appointments.filter((appointment) => appointment.status === "completed").length} completed appointments can move to encounters.`,
      status: "Ready",
    },
  ];

  return (
    <ModulePage
      eyebrow="Scheduling"
      title="Appointments and intake readiness"
      description="Coordinate live visit schedules and prepare booked appointments for eligibility and encounter conversion."
      metrics={metrics}
      queues={queues}
      primaryAction={{ href: "/encounters", label: "Open encounter queue" }}
    >
      <AppointmentCalendarWorkspace
        appointments={appointments}
        patients={patients}
        providers={providers}
        createAppointmentAction={createAppointmentAction}
        runEligibilityCheckAction={runEligibilityCheckAction}
        updateAppointmentAction={updateAppointmentAction}
        updateAppointmentStatusAction={updateAppointmentStatusAction}
        deleteAppointmentAction={deleteAppointmentAction}
      />
    </ModulePage>
  );
}
