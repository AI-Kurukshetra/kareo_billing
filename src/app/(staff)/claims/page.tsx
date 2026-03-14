import {
  createClaimAction,
  recordDenialPredictionFeedbackAction,
  runDenialPredictionAction,
  submitClaimAction,
  updateClaimStatusAction,
} from "@/app/(staff)/actions";
import { ActionDisclosure } from "@/components/action-disclosure";
import { DataTableCard } from "@/components/data-table-card";
import { FormCard } from "@/components/form-card";
import { FormField, SelectField } from "@/components/form-field";
import { ModulePage } from "@/components/module-page";
import { getClaimsPageData } from "@/lib/staff-data";

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? value[0] ?? null : value;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

export default async function ClaimsPage() {
  const { claims, sourceEncounters } = await getClaimsPageData();

  const metrics = [
    {
      label: "Claims in queue",
      value: String(claims.length),
      change: `${sourceEncounters.length} coded encounters are ready for claim generation`,
    },
    {
      label: "Ready to submit",
      value: String(claims.filter((claim) => claim.status === "ready_to_submit").length),
      change: "Claims with no blocking review issues",
    },
    {
      label: "Submitted or active",
      value: String(claims.filter((claim) => ["submitted", "accepted", "in_process"].includes(claim.status)).length),
      change: "Already moving through the payer workflow",
    },
  ];

  const queues = [
    {
      title: "Claim-ready encounters",
      subtitle: `${sourceEncounters.length} encounters have diagnoses and procedures and can be turned into claims now.`,
      status: "Generate",
    },
    {
      title: "Claims needing review",
      subtitle: `${claims.filter((claim) => claim.status === "ready_for_review").length} claims still have high-severity scrubber findings.`,
      status: "Review",
    },
    {
      title: "Submitted claims",
      subtitle: `${claims.filter((claim) => claim.status === "submitted").length} claims are currently in the clearinghouse pipeline.`,
      status: "In process",
    },
  ];

  return (
    <ModulePage
      eyebrow="Claims pipeline"
      title="Claims generation and submission"
      description="Build claims from coded encounters, review line details, and move them through submission and payer follow-up."
      metrics={metrics}
      queues={queues}
      primaryAction={{ href: "/denials", label: "Open denial queue" }}
    >
      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <FormCard
          title="Generate claim from encounter"
          description="Only encounters with diagnoses and procedures appear here. Claim lines are created automatically from the coded procedures."
          action={createClaimAction}
          submitLabel="Generate claim"
          resetOnSuccess
        >
          <SelectField
            label="Encounter"
            name="encounter_id"
            required
            options={sourceEncounters.map((encounter) => {
              const patient = firstRelation<{
                first_name: string;
                last_name: string;
                patient_insurances?: { member_id: string }[];
              }>(encounter.patients);

              return {
                value: encounter.id,
                label: `${encounter.encounter_number} • ${patient ? `${patient.first_name} ${patient.last_name}` : "Patient"} • ${new Date(
                  encounter.encounter_date,
                ).toLocaleDateString()}`,
              };
            })}
          />
          <p className="text-sm leading-6 text-slate-500">
            Claims will be marked `ready_for_review` if the encounter is missing a primary diagnosis,
            place of service, or diagnosis pointers.
          </p>
        </FormCard>

        <DataTableCard
          title="Claim queue"
          subtitle="Live claim rows with linked patient, payer, and financial amounts."
          headers={["Claim", "Patient", "Payer", "Charge", "Patient Resp.", "Status"]}
          rows={claims.map((claim) => {
            const patient = firstRelation<{ first_name: string; last_name: string }>(claim.patients);
            const payer = firstRelation<{ name: string }>(claim.payers);

            return [
              claim.claim_number,
              patient ? `${patient.first_name} ${patient.last_name}` : "Unknown patient",
              payer?.name ?? "Unknown payer",
              formatCurrency(Number(claim.total_charge_amount ?? 0)),
              formatCurrency(Number(claim.patient_responsibility_amount ?? 0)),
              claim.status.replaceAll("_", " "),
            ];
          })}
        />
      </section>

      <section className="grid gap-6">
        {claims.slice(0, 4).map((claim) => {
          const patient = firstRelation<{ first_name: string; last_name: string }>(claim.patients);
          const lines = claim.claim_lines ?? [];
          const edits = claim.claim_edits ?? [];
          const latestPrediction = [...(claim.ai_denial_predictions ?? [])].sort((a, b) =>
            a.created_at < b.created_at ? 1 : -1,
          )[0];
          const latestEvent = [...(claim.claim_status_events ?? [])].sort((a, b) =>
            a.created_at < b.created_at ? 1 : -1,
          )[0];

          return (
            <ActionDisclosure
              key={claim.id}
              title={`Actions for ${claim.claim_number}`}
              description={`${patient ? `${patient.first_name} ${patient.last_name}` : "Unknown patient"} • ${formatCurrency(
                Number(claim.total_charge_amount ?? 0),
              )} total charges • ${claim.status.replaceAll("_", " ")}`}
            >
              <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mt-5 grid gap-4 xl:grid-cols-3">
                  <div>
                    <h3 className="font-semibold text-slate-950">Claim lines</h3>
                    <ul className="mt-3 space-y-2 text-sm text-slate-700">
                      {lines.length > 0 ? (
                        lines.map((line) => (
                          <li key={line.id} className="rounded-2xl bg-slate-50 px-4 py-3">
                            Line {line.line_number} • {line.procedure_code} • {line.units} unit(s) •{" "}
                            {formatCurrency(Number(line.charge_amount ?? 0))}
                          </li>
                        ))
                      ) : (
                        <li className="rounded-2xl bg-slate-50 px-4 py-3 text-slate-500">
                          No line items yet.
                        </li>
                      )}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-950">Claim review</h3>
                    <ul className="mt-3 space-y-2 text-sm text-slate-700">
                      {edits.length > 0 ? (
                        edits.map((edit) => (
                          <li key={edit.id} className="rounded-2xl bg-amber-50 px-4 py-3">
                            {edit.severity.toUpperCase()} • {edit.edit_code} • {edit.message}
                          </li>
                        ))
                      ) : (
                        <li className="rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-700">
                          No scrubber findings. Claim is clean.
                        </li>
                      )}
                    </ul>
                    {latestEvent ? (
                      <p className="mt-4 text-sm text-slate-500">
                        Latest status event: {latestEvent.status.replaceAll("_", " ")} •{" "}
                        {new Date(latestEvent.created_at).toLocaleString()}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-950">AI denial prediction</h3>
                    {latestPrediction ? (
                      <div className="mt-3 space-y-3 text-sm text-slate-700">
                        <div className="rounded-2xl bg-slate-50 px-4 py-3">
                          <p className="font-semibold text-slate-950">
                            {latestPrediction.risk_level.toUpperCase()} risk •{" "}
                            {latestPrediction.risk_score}/100
                          </p>
                          <p className="mt-1 text-slate-600">
                            Confidence {Math.round(Number(latestPrediction.confidence ?? 0) * 100)}%
                          </p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 px-4 py-3">
                          <p className="font-semibold text-slate-950">Top reasons</p>
                          <ul className="mt-2 space-y-1">
                            {(latestPrediction.top_reasons ?? []).map((reason: string, index: number) => (
                              <li key={`${claim.id}-reason-${index}`}>{reason}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-2xl bg-slate-50 px-4 py-3">
                          <p className="font-semibold text-slate-950">Recommended actions</p>
                          <ul className="mt-2 space-y-1">
                            {(latestPrediction.recommended_actions ?? []).map(
                              (action: string, index: number) => (
                                <li key={`${claim.id}-action-${index}`}>{action}</li>
                              ),
                            )}
                          </ul>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 rounded-2xl bg-slate-50 px-4 py-3 text-slate-500">
                        No prediction yet. Run AI review before submission.
                      </div>
                    )}
                  </div>
                </div>
              </article>

              <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
                <div className="grid gap-6">
                  <FormCard
                    title="Run AI denial prediction"
                    description="Generate a structured denial-risk assessment using live claim context and stored claim edits."
                    action={runDenialPredictionAction}
                    submitLabel="Run prediction"
                  >
                    <input type="hidden" name="claim_id" value={claim.id} />
                    <p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                      Prediction runs before submission and stores reasons, missing fields, and recommended fixes.
                    </p>
                  </FormCard>

                  {latestPrediction?.ai_run_id ? (
                    <FormCard
                      title="Prediction feedback"
                      description="Capture whether the AI review was useful without changing claim data automatically."
                      action={recordDenialPredictionFeedbackAction}
                      submitLabel="Save feedback"
                    >
                      <input type="hidden" name="ai_run_id" value={latestPrediction.ai_run_id} />
                      <SelectField
                        label="Outcome"
                        name="outcome"
                        required
                        options={[
                          { value: "accepted", label: "Accepted" },
                          { value: "edited", label: "Edited" },
                          { value: "rejected", label: "Rejected" },
                        ]}
                      />
                      <FormField
                        label="Feedback note"
                        name="feedback_note"
                        placeholder="Prediction was useful because it caught missing diagnosis pointers."
                      />
                    </FormCard>
                  ) : null}
                </div>

                <FormCard
                  title="Submit claim"
                  description="Ready-to-submit claims create a clearinghouse batch and a submitted status event."
                  action={submitClaimAction}
                  submitLabel="Submit claim"
                >
                  <input type="hidden" name="claim_id" value={claim.id} />
                  <p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                    Current state: {claim.status.replaceAll("_", " ")}. Submitted claims move the
                    linked encounter to billed.
                  </p>
                </FormCard>

                <FormCard
                  title="Advance claim status"
                  description="Use this for internal lifecycle control after review, acceptance, denial, or payment updates."
                  action={updateClaimStatusAction}
                  submitLabel="Update claim"
                >
                  <input type="hidden" name="claim_id" value={claim.id} />
                  <SelectField
                    label="Status"
                    name="status"
                    required
                    defaultValue={claim.status}
                    options={[
                      { value: "ready_for_review", label: "Ready for review" },
                      { value: "ready_to_submit", label: "Ready to submit" },
                      { value: "submitted", label: "Submitted" },
                      { value: "accepted", label: "Accepted" },
                      { value: "in_process", label: "In process" },
                      { value: "denied", label: "Denied" },
                      { value: "partially_paid", label: "Partially paid" },
                      { value: "paid", label: "Paid" },
                      { value: "closed", label: "Closed" },
                    ]}
                  />
                  <FormField
                    label="Status note"
                    name="note"
                    placeholder="Payer acknowledged receipt and moved to adjudication."
                  />
                </FormCard>
              </div>
            </ActionDisclosure>
          );
        })}
      </section>
    </ModulePage>
  );
}
