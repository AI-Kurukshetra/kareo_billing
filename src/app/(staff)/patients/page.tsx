import { createPatientAction } from "@/app/(staff)/actions";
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
      description="Manage live patient demographics, contact details, guarantors, and insurance coverage directly from Supabase-backed records."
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
    </ModulePage>
  );
}
