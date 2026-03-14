import { ModulePage } from "@/components/module-page";
import { getDashboardData } from "@/lib/staff-data";

export default async function DashboardPage() {
  const { context, metrics, queues } = await getDashboardData();

  return (
    <ModulePage
      eyebrow="Command center"
      title={`${context.practiceName} revenue dashboard`}
      description={`Live data is now flowing from Supabase for ${context.fullName}. Track claim quality, denials, balances, and operational backlog from one command center.`}
      metrics={metrics}
      queues={queues}
      primaryAction={{ href: "/claims", label: "Open claims queue" }}
    />
  );
}
