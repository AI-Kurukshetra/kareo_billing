import Link from "next/link";
import { getCurrentUserAccess } from "@/lib/auth-access";

export default async function Home() {
  const access = await getCurrentUserAccess();
  const primaryHref = access?.hasStaffAccess
    ? "/dashboard"
    : access?.hasPortalAccess
      ? "/portal"
      : "/login";
  const portalHref = access?.hasPortalAccess ? "/portal" : "/portal/login";

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(165,243,252,0.8),_transparent_28%),radial-gradient(circle_at_bottom_right,_rgba(191,219,254,0.75),_transparent_34%),linear-gradient(160deg,_#f8fafc,_#eef4ff_52%,_#f8fafc)] px-4 py-4 lg:px-6 lg:py-6">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-[1580px] flex-col gap-6 rounded-[2rem] border border-white/80 bg-white/75 p-6 shadow-[0_30px_90px_-48px_rgba(8,47,73,0.35)] backdrop-blur lg:p-8">
        <section className="grid gap-6 rounded-[1.8rem] bg-[linear-gradient(135deg,_rgba(255,255,255,0.9),_rgba(240,249,255,0.96)_55%,_rgba(248,250,252,0.98))] p-6 lg:grid-cols-[1.15fr_0.85fr] lg:p-8">
          <div className="flex flex-col justify-between gap-8">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-cyan-700">
                SmartRCM
              </p>
              <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-slate-950 lg:text-6xl">
                Revenue operations with one shared view of patients, claims, denials, and cash.
              </h1>
              <p className="mt-6 max-w-3xl text-lg leading-8 text-slate-600">
                Staff teams can move from intake to payment posting without losing context, while patients
                get a calmer portal for statements, balances, and payment plans.
              </p>
            </div>

            <div className="flex flex-wrap gap-4">
              <Link
                className="rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700"
                href={primaryHref}
              >
                {access?.hasStaffAccess ? "Open dashboard" : access?.hasPortalAccess ? "Open portal" : "Staff login"}
              </Link>
              <Link
                className="rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-950 hover:text-slate-950"
                href={portalHref}
              >
                {access?.hasPortalAccess ? "Open patient portal" : "Patient portal login"}
              </Link>
            </div>
          </div>

          <section className="grid gap-4">
            <article className="rounded-[1.5rem] border border-slate-200 bg-slate-950 p-6 text-white shadow-[0_24px_70px_-40px_rgba(15,23,42,0.9)]">
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">Operational pulse</p>
              <div className="mt-5 grid gap-4 md:grid-cols-3">
                <div className="rounded-[1.25rem] border border-white/10 bg-white/5 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Claim follow-up</p>
                  <p className="mt-3 text-2xl font-semibold text-white">43 in motion</p>
                  <p className="mt-2 text-sm text-slate-300">Review, submit, and adjudication queues stay aligned.</p>
                </div>
                <div className="rounded-[1.25rem] border border-white/10 bg-white/5 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Patient finance</p>
                  <p className="mt-3 text-2xl font-semibold text-white">$18.7K A/R</p>
                  <p className="mt-2 text-sm text-slate-300">Statements, plans, and collections share the same account context.</p>
                </div>
                <div className="rounded-[1.25rem] border border-white/10 bg-white/5 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Denial recovery</p>
                  <p className="mt-3 text-2xl font-semibold text-white">5 need action</p>
                  <p className="mt-2 text-sm text-slate-300">Escalations stay visible before dollars age out.</p>
                </div>
              </div>
            </article>

            <div className="grid gap-4 lg:grid-cols-3">
              <article className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">
                  Intake to claim
                </p>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  Patient registration, scheduling, encounters, and coding stay connected to the claim queue.
                </p>
              </article>
              <article className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">
                  Finance control
                </p>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  Post payments, issue statements, manage plans, and monitor collections without switching tools.
                </p>
              </article>
              <article className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">
                  Patient clarity
                </p>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  The portal keeps balances, documents, statements, and payment actions understandable for patients.
                </p>
              </article>
            </div>
          </section>
        </section>
      </div>
    </main>
  );
}
