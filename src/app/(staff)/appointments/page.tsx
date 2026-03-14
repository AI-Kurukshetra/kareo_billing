import { createAppointmentAction } from "@/app/(staff)/actions";
import { DataTableCard } from "@/components/data-table-card";
import { FormCard } from "@/components/form-card";
import { FormField, SelectField } from "@/components/form-field";
import { ModulePage } from "@/components/module-page";
import { getAppointmentsPageData } from "@/lib/staff-data";

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? value[0] ?? null : value;
}

export default async function AppointmentsPage() {
  const { appointments, patients, providers } = await getAppointmentsPageData();

  const metrics = [
    { label: "Scheduled visits", value: String(appointments.length), change: "Loaded from live appointment rows" },
    {
      label: "Providers in rotation",
      value: String(providers.length),
      change: "Available for appointment booking",
    },
    {
      label: "Patients available",
      value: String(patients.length),
      change: "Ready to convert into appointments",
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
      subtitle: `${appointments.filter((appointment) => appointment.status === "scheduled").length} visits still need eligibility simulation.`,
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
      <section className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
        <FormCard
          title="Schedule appointment"
          description="Create a booked visit against a real patient and provider."
          action={createAppointmentAction}
          submitLabel="Create appointment"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <SelectField
              label="Patient"
              name="patient_id"
              required
              options={patients.map((patient) => ({
                value: patient.id,
                label: `${patient.first_name} ${patient.last_name} (${patient.medical_record_number})`,
              }))}
            />
            <SelectField
              label="Provider"
              name="provider_id"
              required
              options={providers.map((provider) => ({
                value: provider.id,
                label: `${provider.first_name} ${provider.last_name} • ${provider.provider_type}`,
              }))}
            />
            <FormField label="Visit date" name="visit_date" type="date" required />
            <FormField label="Visit time" name="visit_time" type="time" required />
            <FormField label="Duration (minutes)" name="duration_minutes" type="number" defaultValue="30" />
            <FormField label="Location" name="location" placeholder="Main Clinic" defaultValue="Main Clinic" />
          </div>
          <FormField label="Reason for visit" name="reason_for_visit" placeholder="Follow-up respiratory symptoms" />
        </FormCard>

        <DataTableCard
          title="Appointment queue"
          subtitle="Live booking data with linked patient and provider details."
          headers={["Patient", "Provider", "Visit", "Reason", "Location", "Status"]}
          rows={appointments.map((appointment) => {
            const patient = firstRelation<{ first_name: string; last_name: string }>(appointment.patients);
            const provider = firstRelation<{ first_name: string; last_name: string }>(appointment.providers);

            return [
              patient ? `${patient.first_name} ${patient.last_name}` : "Unknown patient",
              provider ? `${provider.first_name} ${provider.last_name}` : "Unknown provider",
              new Date(appointment.appointment_at).toLocaleString(),
              appointment.reason_for_visit ?? "No reason entered",
              appointment.location ?? "Main Clinic",
              appointment.status,
            ];
          })}
        />
      </section>
    </ModulePage>
  );
}
