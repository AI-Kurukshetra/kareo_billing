import { ModulePage } from "@/components/module-page";
import { moduleMetrics } from "@/lib/app-shell";

export default function PortalDocumentsPage() {
  return (
    <ModulePage
      eyebrow="Portal documents"
      title="Billing documents"
      description="Portal-safe billing files, statements, and supporting documents will surface here once document storage is connected."
      metrics={moduleMetrics.portal}
      queues={[
        {
          title: "Available files",
          subtitle: "Statement PDFs and billing attachments will appear in this queue.",
          status: "Ready",
        },
        {
          title: "Shared recently",
          subtitle: "Newly posted billing documents will be highlighted for quick access.",
          status: "Recent",
        },
        {
          title: "Need another copy?",
          subtitle: "Portal requests for replacement statement copies can be routed back to staff.",
          status: "Support",
        },
      ]}
      primaryAction={{ href: "/portal", label: "Back to overview" }}
    />
  );
}
