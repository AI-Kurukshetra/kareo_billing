import { ModulePage } from "@/components/module-page";
import { AreaTrendCard, BarStatsCard } from "@/components/stat-charts";
import { moduleMetrics } from "@/lib/app-shell";

export default function ReportsPage() {
  const agingTrend = [
    { label: "0-30", value: 124 },
    { label: "31-45", value: 88 },
    { label: "46-60", value: 61 },
    { label: "61-90", value: 39 },
    { label: "90+", value: 22 },
  ];
  const payerPerformance = [
    { label: "Blue Horizon", value: 96, note: "Strong clean-claim performance with low rework volume." },
    { label: "Aetna", value: 92, note: "Stable adjudication timing with moderate follow-up activity." },
    { label: "United", value: 87, note: "Higher edit pressure and slower payment velocity this month." },
    { label: "Cigna", value: 84, note: "Needs closer denial monitoring on specialty visits." },
  ];

  return (
    <ModulePage
      eyebrow="Analytics"
      title="Reporting and revenue analytics"
      description="Monitor collections, denial rates, aging, and cash-flow drivers with reporting focused on operational action."
      metrics={moduleMetrics.reports}
      queues={[
        {
          title: "Revenue leakage review",
          subtitle: "Top unresolved denial categories and low-performing payer patterns are ready for analysis.",
          status: "Analyze",
        },
        {
          title: "A/R aging watchlist",
          subtitle: "Claims over 45 days without adjudication need follow-up.",
          status: "Escalate",
        },
        {
          title: "Accounting export prep",
          subtitle: "Next CSV export window opens after payments are posted.",
          status: "Upcoming",
        },
      ]}
      primaryAction={{ href: "/settings", label: "Open settings" }}
    >
      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <AreaTrendCard
          title="A/R aging distribution"
          subtitle="A quick picture of how balances are spreading across aging buckets."
          data={agingTrend}
          valueSuffix=" accounts"
        />
        <BarStatsCard
          title="Payer performance snapshot"
          subtitle="First-pass strength by payer so low-performing contracts stand out quickly."
          data={payerPerformance}
          valueSuffix="%"
        />
      </section>
    </ModulePage>
  );
}
