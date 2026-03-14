import { createEncounterAction } from "@/app/(staff)/actions";
import { DataTableCard } from "@/components/data-table-card";
import { FormCard } from "@/components/form-card";
import { FormField, SelectField } from "@/components/form-field";
import { ModulePage } from "@/components/module-page";
import { getEncountersPageData } from "@/lib/staff-data";

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? value[0] ?? null : value;
}

export default async function EncountersPage() {
  const { encounters, sourceAppointments } = await getEncountersPageData();

  const metrics = [
    { label: "Encounters open", value: String(encounters.length), change: "Pulled from encounter records" },
    {
      label: "Source appointments",
      value: String(sourceAppointments.length),
      change: "Appointments eligible for conversion",
    },
    {
      label: "Ready for claim", value: String(encounters.filter((encounter) => encounter.status === "ready_for_claim").length), change: "Can move into claim creation" },
  ];

  const queues = [
    {
      title: "Appointments to convert",
      subtitle: `${sourceAppointments.length} appointments can be turned into encounters from this page.`,
      status: "Ready",
    },
    {
      title: "Draft encounters",
      subtitle: `${encounters.filter((encounter) => encounter.status === "draft").length} encounters still need coding or note completion.`,
      status: "Draft",
    },
    {
      title: "Claim-ready encounters",
      subtitle: `${encounters.filter((encounter) => encounter.status === "ready_for_claim").length} encounters are already ready for claim generation.`,
      status: "Next step",
    },
  ];

  return (
    <ModulePage
      eyebrow="Coding workspace"
      title="Encounters and coding review"
      description="Convert appointments into live encounters and prepare them for coding, AI assistance, and claim generation."
      metrics={metrics}
      queues={queues}
      primaryAction={{ href: "/claims", label: "Generate claims" }}
    >
      <section className="grid gap-6 xl:grid-cols-[0.86fr_1.14fr]">
        <FormCard
          title="Create encounter from appointment"
          description="Pick an appointment, attach a starting note, and create a live encounter record."
          action={createEncounterAction}
          submitLabel="Create encounter"
        >
          <SelectField
            label="Appointment"
            name="appointment_id"
            required
            options={sourceAppointments.map((appointment) => ({
              value: appointment.id,
              label: `${new Date(appointment.appointment_at).toLocaleDateString()} • ${
                (() => {
                  const patient = firstRelation<{ first_name: string; last_name: string }>(appointment.patients);
                  return patient ? `${patient.first_name} ${patient.last_name}` : "Patient";
                })()
              }`,
            }))}
          />
          <FormField
            label="Encounter note"
            name="encounter_note"
            placeholder="Patient reports persistent cough; initial documentation complete."
          />
          <FormField label="Place of service" name="place_of_service" defaultValue="11" />
        </FormCard>

        <DataTableCard
          title="Encounter queue"
          subtitle="Live encounter rows created from completed or scheduled visits."
          headers={["Encounter", "Patient", "Provider", "Date", "Status", "Source visit"]}
          rows={encounters.map((encounter) => {
            const patient = firstRelation<{ first_name: string; last_name: string }>(encounter.patients);
            const provider = firstRelation<{ first_name: string; last_name: string }>(encounter.providers);
            const appointment = firstRelation<{ reason_for_visit: string | null }>(encounter.appointments);

            return [
              encounter.encounter_number,
              patient ? `${patient.first_name} ${patient.last_name}` : "Unknown patient",
              provider ? `${provider.first_name} ${provider.last_name}` : "Unknown provider",
              new Date(encounter.encounter_date).toLocaleDateString(),
              encounter.status,
              appointment?.reason_for_visit ?? "Manual encounter",
            ];
          })}
        />
      </section>
    </ModulePage>
  );
}
