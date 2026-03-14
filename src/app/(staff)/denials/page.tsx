import { createDenialAction, updateDenialAction } from "@/app/(staff)/actions";
import { ActionDisclosure } from "@/components/action-disclosure";
import { DataTableCard } from "@/components/data-table-card";
import { FormCard } from "@/components/form-card";
import { FormField, SelectField } from "@/components/form-field";
import { ModulePage } from "@/components/module-page";
import { getDenialsPageData } from "@/lib/staff-data";

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? value[0] ?? null : value;
}

export default async function DenialsPage() {
  const { denials, claimOptions, owners } = await getDenialsPageData();

  const metrics = [
    {
      label: "Open denials",
      value: String(denials.filter((denial) => denial.status !== "resolved").length),
      change: `${denials.filter((denial) => denial.status === "new").length} still untriaged`,
    },
    {
      label: "Appeal-ready",
      value: String(denials.filter((denial) => denial.status === "appeal_ready").length),
      change: "Prepared for resubmission or supporting docs",
    },
    {
      label: "Resubmitted",
      value: String(denials.filter((denial) => denial.status === "resubmitted").length),
      change: "Already moved back into claim processing",
    },
  ];

  const queues = [
    {
      title: "New denials",
      subtitle: `${denials.filter((denial) => denial.status === "new").length} denials still need assignment or initial investigation.`,
      status: "Assign",
    },
    {
      title: "Appeal queue",
      subtitle: `${denials.filter((denial) => denial.status === "appeal_ready").length} denials are staged for staff appeal work.`,
      status: "Ready",
    },
    {
      title: "Due soon",
      subtitle: `${denials.filter((denial) => denial.due_date).length} denials currently carry a due date for follow-up.`,
      status: "Timeline",
    },
  ];

  return (
    <ModulePage
      eyebrow="Recovery"
      title="Denial management"
      description="Work denied claims through investigation, correction, appeal prep, and resubmission using live denial records."
      metrics={metrics}
      queues={queues}
      primaryAction={{ href: "/payments", label: "Review payment posting" }}
    >
      <section className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <FormCard
          title="Open denial"
          description="Create a denial record against an active claim and immediately move that claim into denied status."
          action={createDenialAction}
          submitLabel="Create denial"
          resetOnSuccess
        >
          <SelectField
            label="Claim"
            name="claim_id"
            required
            options={claimOptions.map((claim) => {
              const patient = firstRelation<{ first_name: string; last_name: string }>(claim.patients);

              return {
                value: claim.id,
                label: `${claim.claim_number} • ${patient ? `${patient.first_name} ${patient.last_name}` : "Patient"} • ${claim.status.replaceAll("_", " ")}`,
              };
            })}
          />
          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Denial code" name="denial_code" required placeholder="CO-16" />
            <FormField label="Category" name="denial_category" placeholder="Documentation" />
            <SelectField
              label="Severity"
              name="severity"
              required
              defaultValue="high"
              options={[
                { value: "high", label: "High" },
                { value: "medium", label: "Medium" },
                { value: "low", label: "Low" },
              ]}
            />
            <SelectField
              label="Owner"
              name="owner_user_id"
              options={owners.map((owner) => ({
                value: owner.user_id,
                label: `${owner.full_name} • ${owner.role.replaceAll("_", " ")}`,
              }))}
            />
            <FormField label="Due date" name="due_date" type="date" />
            <FormField label="Appeal deadline" name="appeal_deadline" type="date" />
          </div>
          <FormField
            label="Denial reason"
            name="denial_reason"
            required
            placeholder="Missing encounter note attachment in pre-submission review."
          />
        </FormCard>

        <DataTableCard
          title="Denial queue"
          subtitle="Live denial records linked to claims and recovery status."
          headers={["Claim", "Patient", "Code", "Reason", "Severity", "Status"]}
          rows={denials.map((denial) => {
            const claim = firstRelation<{
              claim_number: string;
              patients?: { first_name: string; last_name: string }[] | { first_name: string; last_name: string };
            }>(denial.claims);
            const patient = firstRelation<{ first_name: string; last_name: string }>(claim?.patients);

            return [
              claim?.claim_number ?? "Unknown claim",
              patient ? `${patient.first_name} ${patient.last_name}` : "Unknown patient",
              denial.denial_code,
              denial.denial_reason,
              denial.severity,
              denial.status.replaceAll("_", " "),
            ];
          })}
        />
      </section>

      <section className="grid gap-6">
        {denials.slice(0, 4).map((denial) => {
          const claim = firstRelation<{
            claim_number: string;
            status: string;
            patients?: { first_name: string; last_name: string }[] | { first_name: string; last_name: string };
          }>(denial.claims);
          const patient = firstRelation<{ first_name: string; last_name: string }>(claim?.patients);
          const actions = [...(denial.denial_actions ?? [])].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

          return (
            <ActionDisclosure
              key={denial.id}
              title={`Actions for ${denial.denial_code}`}
              description={`${claim?.claim_number ?? "Unknown claim"} • ${
                patient ? `${patient.first_name} ${patient.last_name}` : "Unknown patient"
              } • ${denial.status.replaceAll("_", " ")}`}
            >
              <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
                <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
                  <p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700">
                    {denial.denial_reason}
                  </p>

                  <div className="mt-5">
                    <h3 className="font-semibold text-slate-950">Action history</h3>
                    <ul className="mt-3 space-y-2 text-sm text-slate-700">
                      {actions.length > 0 ? (
                        actions.map((action) => (
                          <li key={action.id} className="rounded-2xl bg-slate-50 px-4 py-3">
                            {action.action_type.replaceAll("_", " ")} • {action.action_note ?? "No note"}
                          </li>
                        ))
                      ) : (
                        <li className="rounded-2xl bg-slate-50 px-4 py-3 text-slate-500">
                          No action history yet.
                        </li>
                      )}
                    </ul>
                  </div>
                </article>

                <FormCard
                  title="Manage denial"
                  description={`Claim status is ${claim?.status?.replaceAll("_", " ") ?? "unknown"}. Use this form to assign, advance, or resubmit the denial workflow.`}
                  action={updateDenialAction}
                  submitLabel="Save denial update"
                >
                  <input type="hidden" name="denial_id" value={denial.id} />
                  <div className="grid gap-4 md:grid-cols-2">
                    <SelectField
                      label="Status"
                      name="status"
                      required
                      defaultValue={denial.status}
                      options={[
                        { value: "new", label: "New" },
                        { value: "investigating", label: "Investigating" },
                        { value: "corrected", label: "Corrected" },
                        { value: "appeal_ready", label: "Appeal ready" },
                        { value: "resubmitted", label: "Resubmitted" },
                        { value: "resolved", label: "Resolved" },
                      ]}
                    />
                    <SelectField
                      label="Owner"
                      name="owner_user_id"
                      defaultValue={denial.owner_user_id ?? ""}
                      placeholder="Unassigned"
                      options={owners.map((owner) => ({
                        value: owner.user_id,
                        label: `${owner.full_name} • ${owner.role.replaceAll("_", " ")}`,
                      }))}
                    />
                    <SelectField
                      label="Severity"
                      name="severity"
                      required
                      defaultValue={denial.severity}
                      options={[
                        { value: "high", label: "High" },
                        { value: "medium", label: "Medium" },
                        { value: "low", label: "Low" },
                      ]}
                    />
                    <FormField label="Due date" name="due_date" type="date" defaultValue={denial.due_date ?? ""} />
                    <FormField
                      label="Appeal deadline"
                      name="appeal_deadline"
                      type="date"
                      defaultValue={denial.appeal_deadline ?? ""}
                    />
                  </div>
                  <FormField
                    label="Action note"
                    name="note"
                    placeholder="Corrected documentation and prepared packet for resubmission."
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
