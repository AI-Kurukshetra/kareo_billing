import { ModulePage } from "@/components/module-page";
import { getPortalContext } from "@/lib/portal-data";

export default async function PortalDocumentsPage() {
  const context = await getPortalContext();
  const documents = [
    {
      title: "March billing summary",
      type: "Statement packet",
      updatedAt: "Mar 11, 2026",
      description: "Current balance summary with due date, recent payments, and plan options.",
      status: "Available",
    },
    {
      title: "Payment receipt",
      type: "Receipt",
      updatedAt: "Mar 04, 2026",
      description: "Receipt for the latest posted patient payment including reference and amount.",
      status: "Shared",
    },
    {
      title: "Payment plan terms",
      type: "Plan summary",
      updatedAt: "Feb 27, 2026",
      description: "Installment structure, next due date, and monthly amount for the active arrangement.",
      status: "Current",
    },
  ];

  return (
    <ModulePage
      eyebrow="Portal documents"
      title={`${context.patientName}'s documents`}
      description="Review billing-safe documents, receipts, and account summaries shared to this portal account."
      metrics={[
        {
          label: "Shared files",
          value: String(documents.length),
          change: "Available for review and download",
        },
        {
          label: "Statement packets",
          value: "1",
          change: "Latest account summary is already posted",
        },
        {
          label: "Requests",
          value: "2",
          change: "Recent billing documents were shared this month",
        },
      ]}
      queues={documents.map((document) => ({
        title: document.title,
        subtitle: `${document.type} updated ${document.updatedAt}. ${document.description}`,
        status: document.status,
      }))}
      primaryAction={{ href: "/portal", label: "Back to portal overview" }}
    >
      <section className="grid gap-6 md:grid-cols-3">
        {documents.map((document) => (
          <article
            key={document.title}
            className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.5)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-700">
                  {document.type}
                </p>
                <h2 className="mt-3 text-xl font-semibold tracking-tight text-slate-950">{document.title}</h2>
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                {document.status}
              </span>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-600">{document.description}</p>
            <div className="mt-6 rounded-[1.25rem] bg-slate-50 px-4 py-3 text-sm text-slate-600">
              Updated {document.updatedAt}
            </div>
          </article>
        ))}

        <article className="rounded-[1.75rem] border border-slate-200 bg-[linear-gradient(180deg,_#0f172a,_#162033)] p-6 text-white shadow-[0_18px_50px_-35px_rgba(15,23,42,0.9)] md:col-span-3">
          <h2 className="text-xl font-semibold tracking-tight">Document access</h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
            Billing summaries, receipts, and plan details stay available here so patients can revisit account history without calling the office for another copy.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="rounded-[1.25rem] border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-cyan-300">Statements</p>
              <p className="mt-2 text-sm text-slate-300">Current balance packets and recent statement summaries.</p>
            </div>
            <div className="rounded-[1.25rem] border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-cyan-300">Receipts</p>
              <p className="mt-2 text-sm text-slate-300">Posted payment confirmations with amount and reference details.</p>
            </div>
            <div className="rounded-[1.25rem] border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-cyan-300">Plan terms</p>
              <p className="mt-2 text-sm text-slate-300">Installment summaries that explain due dates and monthly commitments.</p>
            </div>
          </div>
        </article>
      </section>
    </ModulePage>
  );
}
