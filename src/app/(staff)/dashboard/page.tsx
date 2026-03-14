import { ModulePage } from "@/components/module-page";
import { AreaTrendCard, BarStatsCard } from "@/components/stat-charts";
import { getDashboardData } from "@/lib/staff-data";

export default async function DashboardPage() {
  const { context, metrics, queues } = await getDashboardData();
  const trendData = [
    { label: "Mon", value: 72 },
    { label: "Tue", value: 86 },
    { label: "Wed", value: 82 },
    { label: "Thu", value: 94 },
    { label: "Fri", value: 108 },
    { label: "Sat", value: 97 },
  ];
  const workMix = [
    { label: "Claim review", value: 18, note: "Draft and ready-to-submit claims that still need staff eyes." },
    { label: "Denial recovery", value: 7, note: "Open denial records that should move before the next aging step." },
    { label: "Patient finance", value: 12, note: "Statements, plans, and collections work tied to open balances." },
    { label: "Intake cleanup", value: 5, note: "Coverage and scheduling gaps that would create downstream friction." },
  ];

  return (
    <ModulePage
      eyebrow="Command center"
      title={`${context.practiceName} revenue dashboard`}
      description={`Track claim quality, denials, balances, and operational backlog for ${context.fullName} from one command center.`}
      metrics={metrics}
      queues={queues}
      primaryAction={{ href: "/claims", label: "Open claims queue" }}
    >
      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <AreaTrendCard
          title="Weekly operating momentum"
          subtitle="A compact view of throughput across review, submission, and finance follow-up work this week."
          data={trendData}
        />
        <BarStatsCard
          title="Queue mix"
          subtitle="Where the current operational load is sitting right now."
          data={workMix}
        />
      </section>
    </ModulePage>
  );
}
