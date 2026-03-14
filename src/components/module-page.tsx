import Link from "next/link";
import { getModuleExperience, type ActivityItem, type AppMetric, type InsightItem, type QueueItem } from "@/lib/app-shell";

type ModulePageProps = {
  eyebrow: string;
  title: string;
  description: string;
  metrics: AppMetric[];
  queues: QueueItem[];
  activity?: ActivityItem[];
  insights?: InsightItem[];
  primaryAction?: {
    href: string;
    label: string;
  };
  children?: React.ReactNode;
};

function inferTone(value: string) {
  const normalized = value.toLowerCase();

  if (
    normalized.includes("deny") ||
    normalized.includes("blocked") ||
    normalized.includes("failed")
  ) {
    return "negative";
  }

  if (
    normalized.includes("review") ||
    normalized.includes("pending") ||
    normalized.includes("hold") ||
    normalized.includes("waiting") ||
    normalized.includes("warning") ||
    normalized.includes("escalate")
  ) {
    return "warning";
  }

  if (
    normalized.includes("paid") ||
    normalized.includes("ready") ||
    normalized.includes("clear") ||
    normalized.includes("active") ||
    normalized.includes("completed") ||
    normalized.includes("live")
  ) {
    return "positive";
  }

  return "neutral";
}

function badgeClasses(tone: "neutral" | "positive" | "warning" | "negative") {
  if (tone === "positive") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (tone === "warning") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  if (tone === "negative") {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }

  return "border-slate-200 bg-slate-100 text-slate-700";
}

export function ModulePage({
  eyebrow,
  title,
  description,
  metrics,
  queues,
  activity,
  insights,
  primaryAction,
  children,
}: ModulePageProps) {
  const experience = getModuleExperience(eyebrow);
  const resolvedActivity = activity ?? experience.activity;
  const resolvedInsights = insights ?? experience.insights;

  return (
    <main className="space-y-6 pb-6">
      <section className="overflow-hidden rounded-[2rem] border border-white/80 bg-[linear-gradient(135deg,_rgba(255,255,255,0.98),_rgba(240,249,255,0.98)_52%,_rgba(248,250,252,0.98))] p-7 shadow-[0_24px_80px_-38px_rgba(15,23,42,0.45)] lg:p-8">
        <div className="grid gap-6 xl:grid-cols-[1.18fr_0.82fr] xl:items-end">
          <div className="space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.34em] text-cyan-800">
              {eyebrow}
            </p>
            <h1 className="max-w-4xl text-4xl font-semibold tracking-tight text-slate-950 lg:text-[3.2rem]">
              {title}
            </h1>
            <p className="max-w-3xl text-base leading-7 text-slate-600">{description}</p>

            <div className="flex flex-wrap gap-3">
              <div className="inline-flex items-center rounded-full border border-cyan-100 bg-cyan-50 px-4 py-2 text-sm font-semibold text-cyan-800">
                {queues.length} active queue items
              </div>
              <div className="inline-flex items-center rounded-full border border-slate-200 bg-white/90 px-4 py-2 text-sm font-medium text-slate-600">
                {resolvedActivity[0]?.time ?? "Today"} latest operational pulse
              </div>
            </div>

            {primaryAction ? (
              <Link
                href={primaryAction.href}
                className="inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700"
              >
                {primaryAction.label}
              </Link>
            ) : null}
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
            {resolvedInsights.map((insight) => (
              <article
                key={insight.label}
                className="rounded-[1.6rem] border border-slate-200/80 bg-white/88 p-5 shadow-sm shadow-slate-950/5"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.26em] text-slate-500">
                  {insight.label}
                </p>
                <p className="mt-3 text-xl font-semibold tracking-tight text-slate-950">
                  {insight.value}
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{insight.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <article
            key={metric.label}
            className="rounded-[1.75rem] border border-slate-200/90 bg-white/95 p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.5)]"
          >
            <p className="text-sm font-medium text-slate-500">{metric.label}</p>
            <p className="mt-4 text-3xl font-semibold tracking-tight text-slate-950">{metric.value}</p>
            <p className="mt-2 text-sm leading-6 text-cyan-800">{metric.change}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.18fr_0.82fr]">
        <article className="rounded-[1.75rem] border border-slate-200/90 bg-white p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.5)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-slate-950">Operational queue</h2>
              <p className="mt-1 text-sm text-slate-500">Highest value work surfaced above the fold.</p>
            </div>
            <span className="rounded-full border border-cyan-100 bg-cyan-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-700">
              {queues.length} visible
            </span>
          </div>
          <div className="mt-5 space-y-4">
            {queues.map((item) => (
              <div key={item.title} className="rounded-[1.5rem] border border-slate-200/80 bg-slate-50/85 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-slate-950">{item.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{item.subtitle}</p>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${badgeClasses(
                      inferTone(item.status),
                    )}`}
                  >
                    {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </article>

        <div className="grid gap-6">
          <article className="rounded-[1.75rem] border border-slate-200/90 bg-white p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.5)]">
            <h2 className="text-xl font-semibold tracking-tight text-slate-950">Recent activity</h2>
            <div className="mt-5 space-y-4">
              {resolvedActivity.map((item, index) => {
                const tone = item.tone ?? "neutral";

                return (
                  <div key={`${item.time}-${item.title}`} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <span className={`mt-1 h-2.5 w-2.5 rounded-full ${
                        tone === "positive"
                          ? "bg-emerald-500"
                          : tone === "warning"
                            ? "bg-amber-500"
                            : tone === "negative"
                              ? "bg-rose-500"
                              : "bg-cyan-600"
                      }`} />
                      {index < resolvedActivity.length - 1 ? (
                        <span className="mt-2 h-full w-px bg-slate-200" />
                      ) : null}
                    </div>
                    <div className="flex-1 pb-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.26em] text-slate-400">
                        {item.time}
                      </p>
                      <p className="mt-2 text-base font-semibold text-slate-950">{item.title}</p>
                      <p className="mt-1 text-sm leading-6 text-slate-600">{item.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>

          <article className="rounded-[1.75rem] border border-slate-200/90 bg-[linear-gradient(180deg,_#0f172a,_#162033)] p-6 text-white shadow-[0_18px_50px_-35px_rgba(15,23,42,0.9)]">
            <h2 className="text-xl font-semibold tracking-tight">Focus areas</h2>
            <div className="mt-5 space-y-4">
              {resolvedInsights.map((item) => (
                <div key={`focus-${item.label}`} className="rounded-[1.4rem] border border-white/10 bg-white/5 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300">
                    {item.label}
                  </p>
                  <p className="mt-2 text-base font-semibold text-white">{item.value}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{item.detail}</p>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>

      {children ? children : null}
    </main>
  );
}
