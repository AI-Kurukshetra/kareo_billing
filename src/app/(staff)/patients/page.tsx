import {
  archivePatientAction,
  createPatientAction,
  updatePatientAction,
} from "@/app/(staff)/actions";
import { ActionDisclosure } from "@/components/action-disclosure";
import { DataTableCard } from "@/components/data-table-card";
import { FormCard } from "@/components/form-card";
import { FormField, SelectField } from "@/components/form-field";
import { ModulePage } from "@/components/module-page";
import { getPatientsPageData } from "@/lib/staff-data";

export default async function PatientsPage() {
  const { context, patients, payers, payerPlans } = await getPatientsPageData();

  const metrics = [
    { label: "Active patients", value: String(patients.length), change: `Practice: ${context.practiceName}` },
    {
      label: "With insurance",
      value: String(patients.filter((patient) => patient.patient_insurances.length > 0).length),
      change: "Coverage rows linked to patient records",
    },
    {
      label: "Portal-ready profiles",
      value: String(patients.filter((patient) => patient.email).length),
      change: "Patients with email ready for portal invite",
    },
  ];

  const queues = [
    {
      title: "Missing insurance details",
      subtitle: `${patients.filter((patient) => patient.patient_insurances.length === 0).length} patients still need coverage added.`,
      status: "Review",
    },
    {
      title: "New registrations",
      subtitle: `${patients.slice(0, 3).map((patient) => `${patient.first_name} ${patient.last_name}`).join(", ") || "No recent patients"} are the most recent records.`,
      status: "Recent",
    },
    {
      title: "Portal follow-up",
      subtitle: `${patients.filter((patient) => !patient.email).length} patients are missing email for portal onboarding.`,
      status: "Action needed",
    },
  ];

  return (
    <ModulePage
      eyebrow="Patient intake"
      title="Patients and demographics"
      description="Manage patient demographics, contact details, guarantors, and insurance coverage from one intake workspace."
      metrics={metrics}
      queues={queues}
      primaryAction={{ href: "/appointments", label: "Schedule patient visit" }}
    >
      <section className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <FormCard
          title="Register patient"
          description="Create a patient, contact profile, and optional primary insurance in one action."
          action={createPatientAction}
          submitLabel="Create patient"
          resetOnSuccess
        >
          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="First name" name="first_name" required />
            <FormField label="Last name" name="last_name" required />
            <FormField label="Date of birth" name="date_of_birth" type="date" required />
            <FormField label="Sex" name="sex" placeholder="F / M / Other" />
            <FormField label="Preferred language" name="preferred_language" placeholder="English" />
            <FormField label="Phone" name="phone" placeholder="(555) 000-0000" />
            <FormField label="Email" name="email" type="email" placeholder="patient@example.com" />
            <FormField label="Address line 1" name="address_line_1" placeholder="12 Cedar Lane" />
            <FormField label="City" name="city" placeholder="Boston" />
            <FormField label="State" name="state" placeholder="MA" />
            <FormField label="Postal code" name="postal_code" placeholder="02118" />
            <FormField label="Emergency contact" name="emergency_contact_name" placeholder="Darren Morris" />
            <FormField label="Emergency phone" name="emergency_contact_phone" placeholder="(555) 201-8820" />
            <FormField label="Guarantor name" name="guarantor_name" placeholder="Self" />
            <FormField label="Guarantor relationship" name="guarantor_relationship" placeholder="Self" />
            <SelectField
              label="Primary payer"
              name="payer_id"
              options={payers.map((payer) => ({ value: payer.id, label: payer.name }))}
            />
            <SelectField
              label="Payer plan"
              name="payer_plan_id"
              options={payerPlans.map((plan) => ({ value: plan.id, label: plan.plan_name }))}
            />
            <FormField label="Member ID" name="member_id" placeholder="BH-1001" />
            <FormField label="Group number" name="group_number" placeholder="GRP-4401" />
            <FormField label="Subscriber name" name="subscriber_name" placeholder="Self or policy holder" />
            <FormField label="Subscriber relationship" name="subscriber_relationship" placeholder="Self" />
            <FormField label="Effective start" name="effective_start" type="date" />
            <FormField label="Copay amount" name="copay_amount" type="number" placeholder="30" />
            <FormField label="Deductible amount" name="deductible_amount" type="number" placeholder="500" />
          </div>
        </FormCard>

        <DataTableCard
          title="Patient roster"
          subtitle="Live patient records with contact location and insurance readiness."
          headers={["MRN", "Patient", "Contact", "Language", "Insurance", "Status"]}
          rows={patients.map((patient) => [
            patient.medical_record_number,
            `${patient.first_name} ${patient.last_name}`,
            [patient.email, patient.phone, patient.patient_contacts[0] ? `${patient.patient_contacts[0].city ?? ""}, ${patient.patient_contacts[0].state ?? ""}`.trim() : ""]
              .filter(Boolean)
              .join(" • "),
            patient.preferred_language ?? "Not set",
            patient.patient_insurances[0]?.member_id ?? "No policy linked",
            patient.billing_status,
          ])}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        {patients.slice(0, 4).map((patient) => {
          const contact = patient.patient_contacts[0];
          const insurance = patient.patient_insurances[0];

          return (
            <ActionDisclosure
              key={patient.id}
              title={`Update ${patient.first_name} ${patient.last_name}`}
              description="Open edit actions only when needed. Patient records are archived instead of hard-deleted."
            >
              <FormCard
                title="Edit patient"
                description="Update demographics, contact fields, billing status, and the primary insurance snapshot."
                action={updatePatientAction}
                submitLabel="Save updates"
              >
                <input type="hidden" name="patient_id" value={patient.id} />
                <input type="hidden" name="insurance_id" value={insurance?.id ?? ""} />
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField label="First name" name="first_name" required defaultValue={patient.first_name} />
                  <FormField label="Last name" name="last_name" required defaultValue={patient.last_name} />
                  <FormField
                    label="Date of birth"
                    name="date_of_birth"
                    type="date"
                    required
                    defaultValue={patient.date_of_birth}
                  />
                  <FormField label="Sex" name="sex" defaultValue={patient.sex ?? ""} />
                  <FormField
                    label="Preferred language"
                    name="preferred_language"
                    defaultValue={patient.preferred_language ?? ""}
                  />
                  <FormField label="Phone" name="phone" defaultValue={patient.phone ?? ""} />
                  <FormField label="Email" name="email" type="email" defaultValue={patient.email ?? ""} />
                  <SelectField
                    label="Billing status"
                    name="billing_status"
                    defaultValue={patient.billing_status}
                    options={[
                      { value: "active", label: "Active" },
                      { value: "collections_review", label: "Collections review" },
                      { value: "inactive", label: "Inactive" },
                    ]}
                  />
                  <FormField label="Address line 1" name="address_line_1" defaultValue={contact?.address_line_1 ?? ""} />
                  <FormField label="City" name="city" defaultValue={contact?.city ?? ""} />
                  <FormField label="State" name="state" defaultValue={contact?.state ?? ""} />
                  <FormField label="Postal code" name="postal_code" defaultValue={contact?.postal_code ?? ""} />
                  <FormField
                    label="Emergency contact"
                    name="emergency_contact_name"
                    defaultValue={contact?.emergency_contact_name ?? ""}
                  />
                  <FormField
                    label="Emergency phone"
                    name="emergency_contact_phone"
                    defaultValue={contact?.emergency_contact_phone ?? ""}
                  />
                  <FormField label="Guarantor name" name="guarantor_name" defaultValue={contact?.guarantor_name ?? ""} />
                  <FormField
                    label="Guarantor relationship"
                    name="guarantor_relationship"
                    defaultValue={contact?.guarantor_relationship ?? ""}
                  />
                  <SelectField
                    label="Primary payer"
                    name="payer_id"
                    defaultValue={insurance?.payer_id ?? ""}
                    options={payers.map((payer) => ({ value: payer.id, label: payer.name }))}
                  />
                  <SelectField
                    label="Payer plan"
                    name="payer_plan_id"
                    defaultValue={insurance?.payer_plan_id ?? ""}
                    options={payerPlans.map((plan) => ({ value: plan.id, label: plan.plan_name }))}
                  />
                  <FormField label="Member ID" name="member_id" defaultValue={insurance?.member_id ?? ""} />
                  <FormField label="Group number" name="group_number" defaultValue={insurance?.group_number ?? ""} />
                  <FormField
                    label="Subscriber name"
                    name="subscriber_name"
                    defaultValue={insurance?.subscriber_name ?? ""}
                  />
                  <FormField
                    label="Subscriber relationship"
                    name="subscriber_relationship"
                    defaultValue={insurance?.subscriber_relationship ?? ""}
                  />
                  <FormField
                    label="Effective start"
                    name="effective_start"
                    type="date"
                    defaultValue={insurance?.effective_start ?? ""}
                  />
                  <FormField
                    label="Effective end"
                    name="effective_end"
                    type="date"
                    defaultValue={insurance?.effective_end ?? ""}
                  />
                  <FormField
                    label="Copay amount"
                    name="copay_amount"
                    type="number"
                    min={0}
                    step="0.01"
                    defaultValue={insurance?.copay_amount ? String(insurance.copay_amount) : ""}
                  />
                  <FormField
                    label="Deductible amount"
                    name="deductible_amount"
                    type="number"
                    min={0}
                    step="0.01"
                    defaultValue={insurance?.deductible_amount ? String(insurance.deductible_amount) : ""}
                  />
                  <SelectField
                    label="Insurance active"
                    name="insurance_active"
                    defaultValue={insurance ? String(insurance.active) : "true"}
                    options={[
                      { value: "true", label: "Active" },
                      { value: "false", label: "Inactive" },
                    ]}
                  />
                </div>
              </FormCard>

              <FormCard
                title="Archive patient"
                description="Archives the patient from active intake workflows without breaking linked financial history."
                action={archivePatientAction}
                submitLabel="Archive patient"
              >
                <input type="hidden" name="patient_id" value={patient.id} />
                <p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  Use archive instead of delete for patient records that already participate in appointments, encounters, claims, or statements.
                </p>
              </FormCard>
            </ActionDisclosure>
          );
        })}
      </section>
    </ModulePage>
  );
}
