import {
  createPriorAuthorizationAction,
  updatePriorAuthorizationAction,
} from "@/app/(staff)/actions";
import { ActionDisclosure } from "@/components/action-disclosure";
import { DataTableCard } from "@/components/data-table-card";
import { FormCard } from "@/components/form-card";
import { FormField, SelectField } from "@/components/form-field";
import { ModulePage } from "@/components/module-page";
import { getPriorAuthPageData } from "@/lib/staff-data";

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? value[0] ?? null : value;
}

export default async function PriorAuthPage() {
  const { priorAuthorizations, patients, payers, procedureCodes } = await getPriorAuthPageData();
  const activeRequests = priorAuthorizations.filter((item) => !["approved", "denied", "expired"].includes(item.status));
  const expiringSoon = priorAuthorizations.filter((item) => {
    if (!item.expires_on) {
      return false;
    }

    const expiresOn = new Date(item.expires_on);
    const now = new Date();
    const days = Math.ceil((expiresOn.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    return days >= 0 && days <= 14;
  });

  const metrics = [
    {
      label: "Open requests",
      value: String(activeRequests.length),
      change: "Authorization work still pending a final outcome",
    },
    {
      label: "Approved",
      value: String(priorAuthorizations.filter((item) => item.status === "approved").length),
      change: "Ready to support downstream claim submission",
    },
    {
      label: "Expiring soon",
      value: String(expiringSoon.length),
      change: "Authorizations that need follow-up before they lapse",
    },
  ];

  const queues = [
    {
      title: "Pending approval",
      subtitle: `${priorAuthorizations.filter((item) => item.status === "pending").length} requests are waiting on payer response.`,
      status: "Follow up",
    },
    {
      title: "Ready for billing",
      subtitle: `${priorAuthorizations.filter((item) => item.status === "approved").length} approved authorizations can support claims in flight.`,
      status: "Approved",
    },
    {
      title: "Expiring authorizations",
      subtitle: `${expiringSoon.length} records should be reviewed before the next scheduled visit or procedure.`,
      status: "Watch",
    },
  ];

  return (
    <ModulePage
      eyebrow="Authorization desk"
      title="Prior authorization tracking"
      description="Create, monitor, and update prior authorization requests so procedure approvals stay visible before claims reach the payer."
      metrics={metrics}
      queues={queues}
      primaryAction={{ href: "/claims", label: "Back to claims" }}
    >
      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <FormCard
          title="Open authorization request"
          description="Link a patient, payer, and procedure code, then track approval status and expiry in one place."
          action={createPriorAuthorizationAction}
          submitLabel="Create request"
          resetOnSuccess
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
              label="Payer"
              name="payer_id"
              required
              options={payers.map((payer) => ({ value: payer.id, label: payer.name }))}
            />
            <SelectField
              label="Procedure code"
              name="procedure_code"
              required
              options={procedureCodes.map((code) => ({
                value: code.code,
                label: `${code.code} • ${code.short_description}`,
              }))}
            />
            <FormField label="Requested date" name="requested_at" type="date" />
            <FormField label="Expires on" name="expires_on" type="date" />
          </div>
          <FormField
            label="Request note"
            name="note"
            placeholder="Submitted with office note and payer-specific documentation."
          />
        </FormCard>

        <DataTableCard
          title="Authorization queue"
          subtitle="Live prior authorization requests by patient, payer, and procedure."
          headers={["Patient", "Payer", "Procedure", "Requested", "Expires", "Status"]}
          rows={priorAuthorizations.map((item) => {
            const patient = firstRelation<{ first_name: string; last_name: string }>(item.patients);
            const payer = firstRelation<{ name: string }>(item.payers);

            return [
              patient ? `${patient.first_name} ${patient.last_name}` : "Unknown patient",
              payer?.name ?? "Unknown payer",
              item.procedure_code,
              new Date(item.requested_at).toLocaleDateString(),
              item.expires_on ? new Date(item.expires_on).toLocaleDateString() : "Not set",
              item.status,
            ];
          })}
          emptyStateTitle="No authorization requests yet"
          emptyStateDescription="Create the first prior authorization request to start tracking approvals here."
        />
      </section>

      <section className="grid gap-6">
        {priorAuthorizations.slice(0, 5).map((item) => {
          const patient = firstRelation<{ first_name: string; last_name: string }>(item.patients);
          const payer = firstRelation<{ name: string }>(item.payers);
          const events = [...(item.prior_authorization_events ?? [])].sort((a, b) =>
            a.created_at < b.created_at ? 1 : -1,
          );

          return (
            <ActionDisclosure
              key={item.id}
              title={`${item.procedure_code} • ${patient ? `${patient.first_name} ${patient.last_name}` : "Patient"}`}
              description={`${payer?.name ?? "Unknown payer"} • ${item.status} • ${
                item.authorization_number ? `Auth #${item.authorization_number}` : "No auth number yet"
              }`}
            >
              <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
                <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-xl font-semibold tracking-tight text-slate-950">Authorization history</h2>
                  <ul className="mt-5 space-y-3 text-sm text-slate-700">
                    {events.length > 0 ? (
                      events.map((event) => (
                        <li key={event.id} className="rounded-2xl bg-slate-50 px-4 py-3">
                          <p className="font-semibold text-slate-950">
                            {event.status} • {new Date(event.created_at).toLocaleString()}
                          </p>
                          <p className="mt-1 text-slate-600">{event.note ?? "No note recorded."}</p>
                        </li>
                      ))
                    ) : (
                      <li className="rounded-2xl bg-slate-50 px-4 py-3 text-slate-500">
                        No event history recorded yet.
                      </li>
                    )}
                  </ul>
                </article>

                <FormCard
                  title="Update authorization"
                  description="Track payer response, capture authorization numbers, and manage expiration dates."
                  action={updatePriorAuthorizationAction}
                  submitLabel="Save authorization"
                >
                  <input type="hidden" name="prior_authorization_id" value={item.id} />
                  <div className="grid gap-4 md:grid-cols-2">
                    <SelectField
                      label="Status"
                      name="status"
                      required
                      defaultValue={item.status}
                      options={[
                        { value: "requested", label: "Requested" },
                        { value: "pending", label: "Pending" },
                        { value: "approved", label: "Approved" },
                        { value: "denied", label: "Denied" },
                        { value: "expired", label: "Expired" },
                      ]}
                    />
                    <FormField
                      label="Authorization number"
                      name="authorization_number"
                      defaultValue={item.authorization_number ?? ""}
                      placeholder="AUTH-44091"
                    />
                    <FormField
                      label="Expires on"
                      name="expires_on"
                      type="date"
                      defaultValue={item.expires_on ?? ""}
                    />
                  </div>
                  <FormField
                    label="Update note"
                    name="note"
                    placeholder="Approved by payer reviewer after chart note resubmission."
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
