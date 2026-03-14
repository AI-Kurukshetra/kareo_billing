import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { createClient } from "@/lib/supabase/server";

export default async function LoginPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#dff7fb,_transparent_38%),linear-gradient(135deg,_#071b2a,_#0f172a_50%,_#111827)] px-6 py-12 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-6xl items-center gap-12">
        <section className="hidden flex-1 lg:block">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-cyan-300">
            Revenue Cycle Management
          </p>
          <h1 className="mt-6 max-w-2xl text-6xl font-semibold tracking-tight text-white">
            Authenticate the SmartRCM workspace before building the rest of the platform.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
            This setup gives the project a working Supabase session layer, protected
            routes, and the first dashboard entry point for the hackathon build.
          </p>
          <div className="mt-10 grid max-w-xl grid-cols-2 gap-4 text-sm">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="font-semibold text-white">SSR auth</p>
              <p className="mt-2 text-slate-300">
                Cookies stay synced between server rendering and browser state.
              </p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="font-semibold text-white">Protected routes</p>
              <p className="mt-2 text-slate-300">
                Future `/dashboard` modules can rely on authenticated sessions.
              </p>
            </div>
          </div>
        </section>

        <section className="flex flex-1 justify-center">
          <AuthForm />
        </section>
      </div>
    </main>
  );
}
