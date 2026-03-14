import Link from "next/link";
import type { AppMetric, QueueItem } from "@/lib/app-shell";

type ModulePageProps = {
  eyebrow: string;
  title: string;
  description: string;
  metrics: AppMetric[];
  queues: QueueItem[];
  primaryAction?: {
    href: string;
    label: string;
  };
  children?: React.ReactNode;
};

export function ModulePage({
  eyebrow,
  title,
  description,
  metrics,
  queues,
  primaryAction,
  children,
}: ModulePageProps) {
  return (
    <main className="space-y-6">
      <section className="rounded-[2rem] bg-white p-8 shadow-xl shadow-slate-950/5">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-700">
              {eyebrow}
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">
              {title}
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600">{description}</p>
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
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {metrics.map((metric) => (
          <article key={metric.label} className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">{metric.label}</p>
            <p className="mt-4 text-3xl font-semibold tracking-tight text-slate-950">{metric.value}</p>
            <p className="mt-2 text-sm text-cyan-700">{metric.change}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight">Operational queue</h2>
            <span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-700">
              Phase 1
            </span>
          </div>
          <div className="mt-5 space-y-4">
            {queues.map((item) => (
              <div key={item.title} className="rounded-[1.5rem] bg-slate-50 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-slate-950">{item.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{item.subtitle}</p>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm">
                    {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold tracking-tight">Build status</h2>
          <ul className="mt-5 space-y-3 text-sm leading-6 text-slate-600">
            <li>Supabase auth and protected routing are live.</li>
            <li>Repo-tracked migrations and seeded SmartRCM schema are added.</li>
            <li>This module shell is ready for live data queries and server actions.</li>
          </ul>
        </article>
      </section>

      {children ? children : null}
    </main>
  );
}
