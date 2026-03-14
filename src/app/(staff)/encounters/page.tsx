import {
  addEncounterDiagnosisAction,
  addEncounterProcedureAction,
  createEncounterAction,
  runCodingSuggestionsAction,
  updateEncounterAction,
} from "@/app/(staff)/actions";
import { ActionDisclosure } from "@/components/action-disclosure";
import { DataTableCard } from "@/components/data-table-card";
import { FormCard } from "@/components/form-card";
import { FormField, SelectField, TextAreaField } from "@/components/form-field";
import { ModulePage } from "@/components/module-page";
import { getEncountersPageData } from "@/lib/staff-data";

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? value[0] ?? null : value;
}

export default async function EncountersPage() {
  const { encounters, sourceAppointments, diagnosisCodes, procedureCodes } = await getEncountersPageData();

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
          resetOnSuccess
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

      <section className="grid gap-6">
        {encounters.slice(0, 3).map((encounter) => {
          const patient = firstRelation<{ first_name: string; last_name: string }>(encounter.patients);
          const provider = firstRelation<{ first_name: string; last_name: string }>(encounter.providers);
          const diagnoses = encounter.encounter_diagnoses ?? [];
          const procedures = encounter.encounter_procedures ?? [];
          const latestSuggestion = [...(encounter.ai_coding_suggestions ?? [])].sort((a, b) =>
            a.created_at < b.created_at ? 1 : -1,
          )[0];

          return (
            <ActionDisclosure
              key={encounter.id}
              title={`Actions for ${encounter.encounter_number}`}
              description={`Patient: ${patient ? `${patient.first_name} ${patient.last_name}` : "Unknown patient"} • Provider: ${
                provider ? `${provider.first_name} ${provider.last_name}` : "Unknown provider"
              } • Status: ${encounter.status.replaceAll("_", " ")}`}
            >
              <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-xl font-semibold tracking-tight">Coding snapshot</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Diagnoses and procedures added here will feed the next claim generation step.
                </p>
                <div className="mt-5 space-y-4 text-sm text-slate-700">
                  <div>
                    <h3 className="font-semibold text-slate-950">Diagnoses</h3>
                    <ul className="mt-2 space-y-2">
                      {diagnoses.length > 0 ? (
                        diagnoses.map((diagnosis) => {
                          const code = firstRelation<{ code: string; short_description: string }>(
                            diagnosis.diagnosis_codes,
                          );

                          return (
                            <li key={diagnosis.id} className="rounded-2xl bg-slate-50 px-4 py-3">
                              {diagnosis.diagnosis_order}. {code?.code ?? "Code"} -{" "}
                              {code?.short_description ?? "Diagnosis"}
                              {diagnosis.is_primary ? " • Primary" : ""}
                            </li>
                          );
                        })
                      ) : (
                        <li className="rounded-2xl bg-slate-50 px-4 py-3 text-slate-500">
                          No diagnoses added yet.
                        </li>
                      )}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-950">Procedures</h3>
                    <ul className="mt-2 space-y-2">
                      {procedures.length > 0 ? (
                        procedures.map((procedure) => {
                          const code = firstRelation<{
                            code: string;
                            short_description: string;
                            code_system: string;
                          }>(procedure.procedure_codes);

                          return (
                            <li key={procedure.id} className="rounded-2xl bg-slate-50 px-4 py-3">
                              {code?.code ?? "Code"} ({code?.code_system ?? "PROC"}) -{" "}
                              {code?.short_description ?? "Procedure"} • {procedure.units} unit(s) • $
                              {Number(procedure.charge_amount).toFixed(2)}
                            </li>
                          );
                        })
                      ) : (
                        <li className="rounded-2xl bg-slate-50 px-4 py-3 text-slate-500">
                          No procedures added yet.
                        </li>
                      )}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-950">AI coding suggestions</h3>
                    {latestSuggestion ? (
                      <div className="mt-2 space-y-3">
                        <div className="rounded-2xl bg-cyan-50 px-4 py-3">
                          <p className="font-semibold text-slate-950">
                            Confidence {Math.round(Number(latestSuggestion.confidence ?? 0) * 100)}%
                          </p>
                          <p className="mt-1 text-slate-600">{latestSuggestion.rationale}</p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 px-4 py-3">
                          <p className="font-semibold text-slate-950">Suggested ICD codes</p>
                          <ul className="mt-2 space-y-1">
                            {(latestSuggestion.suggested_diagnosis_codes ?? []).map(
                              (
                                suggestion: { code: string; reason: string; confidence: number },
                                index: number,
                              ) => (
                                <li key={`${encounter.id}-dx-suggestion-${index}`}>
                                  {suggestion.code} • {suggestion.reason}
                                </li>
                              ),
                            )}
                          </ul>
                        </div>
                        <div className="rounded-2xl bg-slate-50 px-4 py-3">
                          <p className="font-semibold text-slate-950">Suggested CPT / HCPCS codes</p>
                          <ul className="mt-2 space-y-1">
                            {(latestSuggestion.suggested_procedure_codes ?? []).map(
                              (
                                suggestion: { code: string; reason: string; confidence: number },
                                index: number,
                              ) => (
                                <li key={`${encounter.id}-proc-suggestion-${index}`}>
                                  {suggestion.code} • {suggestion.reason}
                                </li>
                              ),
                            )}
                          </ul>
                        </div>
                        <div className="rounded-2xl bg-slate-50 px-4 py-3">
                          <p className="font-semibold text-slate-950">Modifier review</p>
                          <ul className="mt-2 space-y-1">
                            {(latestSuggestion.modifier_suggestions ?? []).length > 0 ? (
                              (latestSuggestion.modifier_suggestions ?? []).map(
                                (
                                  suggestion: {
                                    code: string;
                                    target_procedure_code?: string;
                                    reason: string;
                                  },
                                  index: number,
                                ) => (
                                  <li key={`${encounter.id}-mod-suggestion-${index}`}>
                                    {suggestion.code}
                                    {suggestion.target_procedure_code
                                      ? ` on ${suggestion.target_procedure_code}`
                                      : ""}{" "}
                                    • {suggestion.reason}
                                  </li>
                                ),
                              )
                            ) : (
                              <li>No modifier suggestions.</li>
                            )}
                          </ul>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 rounded-2xl bg-slate-50 px-4 py-3 text-slate-500">
                        No AI coding suggestions yet.
                      </div>
                    )}
                  </div>
                </div>
              </article>

              <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                <div className="grid gap-6">
                  <FormCard
                    title={`Edit ${encounter.encounter_number}`}
                    description="Update the encounter note, status, and place of service only when needed."
                    action={updateEncounterAction}
                    submitLabel="Save encounter"
                  >
                    <input type="hidden" name="encounter_id" value={encounter.id} />
                    <div className="grid gap-4 md:grid-cols-2">
                      <FormField
                        label="Encounter date"
                        name="encounter_date"
                        type="date"
                        required
                        defaultValue={encounter.encounter_date}
                      />
                      <SelectField
                        label="Status"
                        name="status"
                        required
                        defaultValue={encounter.status}
                        options={[
                          { value: "draft", label: "Draft" },
                          { value: "ready_for_coding", label: "Ready for coding" },
                          { value: "ready_for_claim", label: "Ready for claim" },
                          { value: "billed", label: "Billed" },
                          { value: "closed", label: "Closed" },
                        ]}
                      />
                      <FormField
                        label="Place of service"
                        name="place_of_service"
                        defaultValue={encounter.place_of_service ?? "11"}
                      />
                    </div>
                    <TextAreaField
                      label="Encounter note"
                      name="encounter_note"
                      defaultValue={encounter.encounter_note ?? ""}
                      placeholder="Summarize clinical note, billing context, and coding follow-up."
                    />
                  </FormCard>

                  <FormCard
                    title="Run AI coding suggestions"
                    description="Use the encounter note and current coding to suggest ICD, CPT, and modifier review."
                    action={runCodingSuggestionsAction}
                    submitLabel="Run suggestions"
                  >
                    <input type="hidden" name="encounter_id" value={encounter.id} />
                    <p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                      Suggestions are stored for review only. They do not auto-add codes to the encounter.
                    </p>
                  </FormCard>
                </div>

                <div className="grid gap-6">
                  <FormCard
                    title="Add diagnosis"
                    description="Link an ICD code to this encounter and control diagnosis order for claim pointers."
                    action={addEncounterDiagnosisAction}
                    submitLabel="Add diagnosis"
                  >
                    <input type="hidden" name="encounter_id" value={encounter.id} />
                    <div className="grid gap-4 md:grid-cols-2">
                      <SelectField
                        label="Diagnosis code"
                        name="diagnosis_code_id"
                        required
                        options={diagnosisCodes.map((code) => ({
                          value: code.id,
                          label: `${code.code} • ${code.short_description}`,
                        }))}
                      />
                      <FormField
                        label="Diagnosis order"
                        name="diagnosis_order"
                        type="number"
                        min={1}
                        defaultValue={String(diagnoses.length + 1)}
                      />
                      <SelectField
                        label="Primary diagnosis"
                        name="is_primary"
                        required
                        defaultValue={diagnoses.some((diagnosis) => diagnosis.is_primary) ? "false" : "true"}
                        options={[
                          { value: "true", label: "Yes" },
                          { value: "false", label: "No" },
                        ]}
                      />
                    </div>
                  </FormCard>

                  <FormCard
                    title="Add procedure"
                    description="Attach CPT or HCPCS procedure rows with modifiers, charge amount, and diagnosis pointers."
                    action={addEncounterProcedureAction}
                    submitLabel="Add procedure"
                  >
                    <input type="hidden" name="encounter_id" value={encounter.id} />
                    <div className="grid gap-4 md:grid-cols-2">
                      <SelectField
                        label="Procedure code"
                        name="procedure_code_id"
                        required
                        options={procedureCodes.map((code) => ({
                          value: code.id,
                          label: `${code.code} (${code.code_system}) • ${code.short_description}`,
                        }))}
                      />
                      <FormField label="Units" name="units" type="number" min={1} defaultValue="1" />
                      <FormField
                        label="Charge amount"
                        name="charge_amount"
                        type="number"
                        min={0}
                        step="0.01"
                        defaultValue="0"
                      />
                      <FormField
                        label="Modifier codes"
                        name="modifier_codes"
                        placeholder="25,95"
                      />
                      <FormField
                        label="Diagnosis pointers"
                        name="diagnosis_pointers"
                        placeholder="1,2"
                      />
                    </div>
                    <p className="text-sm leading-6 text-slate-500">
                      Diagnosis pointers should reference the diagnosis order values shown above.
                    </p>
                  </FormCard>
                </div>
              </div>
            </ActionDisclosure>
          );
        })}
      </section>
    </ModulePage>
  );
}
