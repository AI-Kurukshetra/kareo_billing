import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_#cffafe,_transparent_30%),radial-gradient(circle_at_bottom_right,_#dbeafe,_transparent_34%),linear-gradient(160deg,_#f8fafc,_#eef2ff_52%,_#f8fafc)] px-6 py-12">
      <div className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-6xl flex-col justify-between gap-10 rounded-[2rem] border border-white/70 bg-white/80 p-8 shadow-2xl shadow-cyan-950/10 backdrop-blur lg:p-12">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-cyan-700">
              SmartRCM Pro
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950 lg:text-6xl">
              Revenue cycle management, ready for the hackathon build.
            </h1>
          </div>
          <div className="hidden rounded-full border border-cyan-100 bg-cyan-50 px-4 py-2 text-sm font-medium text-cyan-900 md:block">
            Next.js + Supabase
          </div>
        </div>

        <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <section>
            <p className="max-w-2xl text-lg leading-8 text-slate-600">
              The app now has a real Supabase-backed auth layer, protected
              dashboard routing, and a clean starting point for patients, claims,
              denials, and payments.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                className="rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700"
                href={user ? "/dashboard" : "/login"}
              >
                {user ? "Open dashboard" : "Open login"}
              </Link>
              <Link
                className="rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-950 hover:text-slate-950"
                href={user ? "/portal" : "/login"}
              >
                Open patient portal
              </Link>
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-3 lg:grid-cols-1">
            <article className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">
                Auth
              </p>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Email/password sign-in and sign-up are wired to Supabase Auth.
              </p>
            </article>
            <article className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">
                SSR
              </p>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Server components can read the current authenticated user securely.
              </p>
            </article>
            <article className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">
                Ready
              </p>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Dashboard is protected and ready for SmartRCM feature work.
              </p>
            </article>
          </section>
        </div>
      </div>
    </main>
  );
}
