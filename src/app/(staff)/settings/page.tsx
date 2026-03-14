import {
  createAccountingExportAction,
  createWorkflowRuleAction,
  runBatchJobAction,
  updateWorkflowRuleAction,
} from "@/app/(staff)/actions";
import { ActionDisclosure } from "@/components/action-disclosure";
import { DataTableCard } from "@/components/data-table-card";
import { FormCard } from "@/components/form-card";
import { FormField, SelectField, TextAreaField } from "@/components/form-field";
import { ModulePage } from "@/components/module-page";
import { getSettingsPageData } from "@/lib/staff-data";

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}

function buildCsvPreview(lines: Array<{
  source_type: string;
  source_id: string | null;
  debit_amount: number;
  credit_amount: number;
  description: string | null;
}>) {
  const header = "source_type,source_id,debit_amount,credit_amount,description";
  const rows = lines.map((line) =>
    [
      line.source_type,
      line.source_id ?? "",
      Number(line.debit_amount ?? 0).toFixed(2),
      Number(line.credit_amount ?? 0).toFixed(2),
      `"${(line.description ?? "").replaceAll('"', '""')}"`,
    ].join(","),
  );

  return [header, ...rows].join("\n");
}

export default async function SettingsPage() {
  const { workflowRules, batchJobs, accountingExports, auditLogs, claims, denials, payments } =
    await getSettingsPageData();
  const activeRules = workflowRules.filter((rule) => rule.rule_status === "active");

  return (
    <ModulePage
      eyebrow="Operations control"
      title="Automation, exports, and audit"
      description="Configure workflow rules, run internal batch operations, generate accounting exports, and review audit history from one operational control center."
      metrics={[
        {
          label: "Workflow rules",
          value: String(workflowRules.length),
          change: `${activeRules.length} rules currently active`,
        },
        {
          label: "Batch jobs",
          value: String(batchJobs.length),
          change: `${batchJobs.filter((job) => job.job_status === "completed").length} completed successfully`,
        },
        {
          label: "Accounting exports",
          value: String(accountingExports.length),
          change: `${accountingExports.reduce((count, item) => count + item.accounting_export_lines.length, 0)} export lines generated`,
        },
      ]}
      queues={[
        {
          title: "Automation review",
          subtitle: `${activeRules.length} rules are actively routing staff work or follow-up actions.`,
          status: "Rules",
        },
        {
          title: "Batch operations",
          subtitle: `${batchJobs.filter((job) => job.job_status !== "completed").length} jobs are still queued or running.`,
          status: "Batch",
        },
        {
          title: "Audit visibility",
          subtitle: `${auditLogs.length} recent operational events are visible for compliance review.`,
          status: "Audit",
        },
      ]}
      primaryAction={{ href: "/dashboard", label: "Back to dashboard" }}
    >
      <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <FormCard
          title="Create workflow rule"
          description="Define an internal automation rule with explicit trigger, conditions, and actions stored as JSON."
          action={createWorkflowRuleAction}
          submitLabel="Create rule"
          resetOnSuccess
        >
          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Rule name" name="rule_name" required placeholder="Escalate unresolved CO-16 denials" />
            <FormField label="Trigger event" name="trigger_event" required placeholder="denial.created" />
            <SelectField
              label="Status"
              name="rule_status"
              required
              defaultValue="draft"
              options={[
                { value: "draft", label: "Draft" },
                { value: "active", label: "Active" },
                { value: "paused", label: "Paused" },
              ]}
            />
          </div>
          <TextAreaField
            label="Conditions JSON"
            name="conditions_json"
            defaultValue={'{"status":["new"],"severity":["high"]}'}
            rows={4}
          />
          <TextAreaField
            label="Actions JSON"
            name="actions_json"
            defaultValue={'[{"type":"assign_owner","value":"billing_manager"},{"type":"set_due_in_days","value":2}]'}
            rows={4}
          />
        </FormCard>

        <div className="grid gap-6">
          <FormCard
            title="Run claim batch"
            description="Update a set of claims in one operation and write claim timeline events for every record touched."
            action={runBatchJobAction}
            submitLabel="Run claim batch"
          >
            <input type="hidden" name="job_type" value="claim_status_batch" />
            <div className="grid gap-4 md:grid-cols-2">
              <SelectField
                label="Current status"
                name="current_status"
                defaultValue="ready_for_review"
                options={[
                  { value: "all", label: "All claim statuses" },
                  { value: "ready_for_review", label: "Ready for review" },
                  { value: "ready_to_submit", label: "Ready to submit" },
                  { value: "submitted", label: "Submitted" },
                  { value: "accepted", label: "Accepted" },
                  { value: "in_process", label: "In process" },
                  { value: "denied", label: "Denied" },
                ]}
              />
              <SelectField
                label="Target status"
                name="target_status"
                required
                defaultValue="ready_to_submit"
                options={[
                  { value: "ready_for_review", label: "Ready for review" },
                  { value: "ready_to_submit", label: "Ready to submit" },
                  { value: "submitted", label: "Submitted" },
                  { value: "accepted", label: "Accepted" },
                  { value: "in_process", label: "In process" },
                  { value: "closed", label: "Closed" },
                ]}
              />
              <FormField label="Limit" name="limit" type="number" defaultValue="10" min={1} />
            </div>
          </FormCard>

          <FormCard
            title="Run denial batch"
            description="Advance denials in bulk and generate denial action history for the affected records."
            action={runBatchJobAction}
            submitLabel="Run denial batch"
          >
            <input type="hidden" name="job_type" value="denial_follow_up_batch" />
            <div className="grid gap-4 md:grid-cols-2">
              <SelectField
                label="Current status"
                name="current_status"
                defaultValue="new"
                options={[
                  { value: "all", label: "All denial statuses" },
                  { value: "new", label: "New" },
                  { value: "investigating", label: "Investigating" },
                  { value: "corrected", label: "Corrected" },
                  { value: "appeal_ready", label: "Appeal ready" },
                  { value: "resubmitted", label: "Resubmitted" },
                ]}
              />
              <SelectField
                label="Target status"
                name="target_status"
                required
                defaultValue="investigating"
                options={[
                  { value: "investigating", label: "Investigating" },
                  { value: "corrected", label: "Corrected" },
                  { value: "appeal_ready", label: "Appeal ready" },
                  { value: "resubmitted", label: "Resubmitted" },
                  { value: "resolved", label: "Resolved" },
                ]}
              />
              <FormField label="Limit" name="limit" type="number" defaultValue="10" min={1} />
            </div>
          </FormCard>

          <FormCard
            title="Run payment reconciliation"
            description="Recompute claim payment state and patient ledgers for a batch of recent payments."
            action={runBatchJobAction}
            submitLabel="Run payment batch"
          >
            <input type="hidden" name="job_type" value="payment_reconciliation_batch" />
            <div className="grid gap-4 md:grid-cols-2">
              <SelectField
                label="Payment source"
                name="payment_source"
                defaultValue="all"
                options={[
                  { value: "all", label: "All payments" },
                  { value: "payer", label: "Payer payments" },
                  { value: "patient", label: "Patient payments" },
                ]}
              />
              <FormField label="Limit" name="limit" type="number" defaultValue="10" min={1} />
            </div>
          </FormCard>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <FormCard
          title="Generate accounting export"
          description="Create a CSV-oriented export run from statement and payment activity stored in SmartRCM."
          action={createAccountingExportAction}
          submitLabel="Generate export"
          resetOnSuccess
        >
          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Export name" name="export_name" required placeholder="Month-end revenue export" />
            <SelectField
              label="Source scope"
              name="source_scope"
              required
              defaultValue="mixed"
              options={[
                { value: "mixed", label: "Payments and statements" },
                { value: "payments", label: "Payments only" },
                { value: "statements", label: "Statements only" },
              ]}
            />
            <FormField label="Line limit" name="line_limit" type="number" defaultValue="20" min={1} />
          </div>
        </FormCard>

        <DataTableCard
          title="Operations snapshot"
          subtitle="Current record volume across the queues this control center can act on."
          headers={["Area", "Count", "Operational note"]}
          rows={[
            ["Claims", String(claims.length), "Available for claim batch operations and downstream export context."],
            ["Denials", String(denials.length), "Available for denial batch follow-up and rule-driven routing."],
            ["Payments", String(payments.length), "Available for batch reconciliation and accounting exports."],
          ]}
        />
      </section>

      <section className="grid gap-6">
        {workflowRules.slice(0, 6).map((rule) => (
          <ActionDisclosure
            key={rule.id}
            title={rule.rule_name}
            description={`${rule.trigger_event} • ${rule.rule_status} • updated ${new Date(rule.updated_at).toLocaleString()}`}
          >
            <FormCard
              title="Edit workflow rule"
              description="Update the trigger, status, or JSON configuration for this automation rule."
              action={updateWorkflowRuleAction}
              submitLabel="Save rule"
            >
              <input type="hidden" name="rule_id" value={rule.id} />
              <div className="grid gap-4 md:grid-cols-2">
                <FormField label="Rule name" name="rule_name" required defaultValue={rule.rule_name} />
                <FormField label="Trigger event" name="trigger_event" required defaultValue={rule.trigger_event} />
                <SelectField
                  label="Status"
                  name="rule_status"
                  required
                  defaultValue={rule.rule_status}
                  options={[
                    { value: "draft", label: "Draft" },
                    { value: "active", label: "Active" },
                    { value: "paused", label: "Paused" },
                  ]}
                />
              </div>
              <TextAreaField
                label="Conditions JSON"
                name="conditions_json"
                defaultValue={JSON.stringify(rule.conditions ?? {}, null, 2)}
                rows={4}
              />
              <TextAreaField
                label="Actions JSON"
                name="actions_json"
                defaultValue={JSON.stringify(rule.actions ?? [], null, 2)}
                rows={4}
              />
            </FormCard>
          </ActionDisclosure>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <DataTableCard
          title="Batch job history"
          subtitle="Recent internal batch operations across claims, denials, and payments."
          headers={["Type", "Status", "Started", "Finished", "Result"]}
          rows={batchJobs.map((job) => [
            job.job_type,
            job.job_status,
            job.started_at ? new Date(job.started_at).toLocaleString() : "Not started",
            job.finished_at ? new Date(job.finished_at).toLocaleString() : "Not finished",
            JSON.stringify(job.result_summary ?? {}),
          ])}
          emptyStateTitle="No batch jobs yet"
          emptyStateDescription="Run a claim, denial, or payment batch to create operational job history."
        />

        <DataTableCard
          title="Audit activity"
          subtitle="Recent compliance-relevant activity captured from staff actions."
          headers={["When", "Actor", "Entity", "Action", "Details"]}
          rows={auditLogs.map((log) => [
            new Date(log.created_at).toLocaleString(),
            log.actor_name,
            log.entity_type,
            log.action,
            JSON.stringify(log.details ?? {}),
          ])}
          emptyStateTitle="No audit events yet"
          emptyStateDescription="Audit entries will appear here as operational actions are performed."
        />
      </section>

      <section className="grid gap-6">
        {accountingExports.slice(0, 4).map((item) => (
          <ActionDisclosure
            key={item.id}
            title={item.export_name}
            description={`${item.export_status} • ${item.accounting_export_lines.length} lines • ${new Date(item.created_at).toLocaleString()}`}
          >
            <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
              <DataTableCard
                title="Export lines"
                subtitle="Debit and credit rows generated for this accounting export run."
                headers={["Source", "Source ID", "Debit", "Credit", "Description"]}
                rows={item.accounting_export_lines.map((line) => [
                  line.source_type,
                  line.source_id ?? "N/A",
                  formatCurrency(Number(line.debit_amount ?? 0)),
                  formatCurrency(Number(line.credit_amount ?? 0)),
                  line.description ?? "No description",
                ])}
                emptyStateTitle="No export lines"
                emptyStateDescription="Generate a broader export scope or increase the line limit to populate this run."
              />

              <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-xl font-semibold tracking-tight text-slate-950">CSV preview</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  This preview shows the rows that would be written into the export file.
                </p>
                <pre className="mt-5 overflow-x-auto rounded-[1.5rem] bg-slate-950 p-4 text-xs leading-6 text-slate-100">
                  {buildCsvPreview(item.accounting_export_lines)}
                </pre>
              </article>
            </div>
          </ActionDisclosure>
        ))}
      </section>
    </ModulePage>
  );
}
