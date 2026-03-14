import { createDocumentAction } from "@/app/(staff)/actions";
import { DataTableCard } from "@/components/data-table-card";
import { FormCard } from "@/components/form-card";
import { FormField, SelectField } from "@/components/form-field";
import { ModulePage } from "@/components/module-page";
import { getDocumentsPageData } from "@/lib/staff-data";

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? value[0] ?? null : value;
}

export default async function DocumentsPage() {
  const { documents, documentLinks, patients, claims, denials } = await getDocumentsPageData();
  const linksByDocument = new Map<string, typeof documentLinks>();

  (documentLinks ?? []).forEach((link) => {
    linksByDocument.set(link.document_id, [...(linksByDocument.get(link.document_id) ?? []), link]);
  });

  const linkOptions = [
    ...patients.map((patient) => ({
      value: `patient:${patient.id}`,
      label: `Patient • ${patient.first_name} ${patient.last_name} (${patient.medical_record_number})`,
    })),
    ...claims.map((claim) => {
      const patient = firstRelation<{ first_name: string; last_name: string }>(claim.patients);

      return {
        value: `claim:${claim.id}`,
        label: `Claim • ${claim.claim_number}${patient ? ` • ${patient.first_name} ${patient.last_name}` : ""}`,
      };
    }),
    ...denials.map((denial) => {
      const claim = firstRelation<{ claim_number: string }>(denial.claims);

      return {
        value: `denial:${denial.id}`,
        label: `Denial • ${denial.denial_code}${claim ? ` • ${claim.claim_number}` : ""}`,
      };
    }),
  ];

  const patientLinked = documentLinks.filter((link) => link.entity_type === "patient").length;
  const claimLinked = documentLinks.filter((link) => link.entity_type === "claim").length;
  const denialLinked = documentLinks.filter((link) => link.entity_type === "denial").length;

  const resolveEntityLabel = (entityType: string, entityId: string) => {
    if (entityType === "patient") {
      const patient = patients.find((item) => item.id === entityId);
      return patient ? `${patient.first_name} ${patient.last_name}` : "Patient";
    }

    if (entityType === "claim") {
      const claim = claims.find((item) => item.id === entityId);
      return claim ? claim.claim_number : "Claim";
    }

    if (entityType === "denial") {
      const denial = denials.find((item) => item.id === entityId);
      return denial ? denial.denial_code : "Denial";
    }

    return entityType;
  };

  return (
    <ModulePage
      eyebrow="Document control"
      title="Staff document management"
      description="Attach internal documents to patients, claims, and denials so support files stay visible where staff do the work."
      metrics={[
        {
          label: "Stored records",
          value: String(documents.length),
          change: "Internal document references currently indexed in the workspace",
        },
        {
          label: "Patient-linked",
          value: String(patientLinked),
          change: "Documents attached directly to patient records",
        },
        {
          label: "Claim and denial-linked",
          value: String(claimLinked + denialLinked),
          change: "Support files tied to reimbursement workflows",
        },
      ]}
      queues={[
        {
          title: "Claim support files",
          subtitle: `${claimLinked} documents are attached to claims for review, submission, or follow-up.`,
          status: "Claims",
        },
        {
          title: "Denial recovery packets",
          subtitle: `${denialLinked} files are linked to denial records for correction or appeal support.`,
          status: "Recovery",
        },
        {
          title: "Patient-facing support",
          subtitle: `${patientLinked} files are tied directly to patient records for balance or statement follow-up.`,
          status: "Patients",
        },
      ]}
      primaryAction={{ href: "/denials", label: "Back to denials" }}
    >
      <section className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <FormCard
          title="Link internal document"
          description="Register a file reference and attach it to a patient, claim, or denial without leaving the workspace."
          action={createDocumentAction}
          submitLabel="Link document"
          resetOnSuccess
        >
          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="File name" name="file_name" required placeholder="appeal-letter-co16.pdf" />
            <FormField label="MIME type" name="mime_type" placeholder="application/pdf" />
            <FormField label="Bucket" name="bucket_name" defaultValue="internal-docs" />
            <SelectField label="Link target" name="link_target" required options={linkOptions} />
          </div>
          <p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
            This stores document metadata and a linked record reference inside SmartRCM so staff can retrieve support files in context.
          </p>
        </FormCard>

        <DataTableCard
          title="Document register"
          subtitle="Recent internal documents and the records they support."
          headers={["File", "Type", "Path", "Linked to", "Created"]}
          rows={documents.map((document) => {
            const links = linksByDocument.get(document.id) ?? [];

            return [
              document.file_name,
              document.mime_type ?? "Unknown",
              document.storage_path,
              links.length > 0
                ? links
                    .map((link) => `${link.entity_type}: ${resolveEntityLabel(link.entity_type, link.entity_id)}`)
                    .join(" • ")
                : "No links",
              new Date(document.created_at).toLocaleString(),
            ];
          })}
          emptyStateTitle="No document records yet"
          emptyStateDescription="Link claim packets, denial letters, or patient support files to start building your internal document register."
        />
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        {documents.slice(0, 6).map((document) => {
          const links = linksByDocument.get(document.id) ?? [];

          return (
            <article
              key={document.id}
              className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.5)]"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-700">
                {document.mime_type ?? "Internal file"}
              </p>
              <h2 className="mt-3 text-lg font-semibold tracking-tight text-slate-950">{document.file_name}</h2>
              <p className="mt-3 break-all text-sm leading-6 text-slate-600">{document.storage_path}</p>
              <div className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {links.length > 0
                  ? links
                      .map((link) => `${link.entity_type}: ${resolveEntityLabel(link.entity_type, link.entity_id)}`)
                      .join(" • ")
                  : "No linked records"}
              </div>
              <p className="mt-4 text-xs uppercase tracking-[0.2em] text-slate-500">
                {new Date(document.created_at).toLocaleString()}
              </p>
            </article>
          );
        })}
      </section>
    </ModulePage>
  );
}
