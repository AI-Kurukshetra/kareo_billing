import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUserAccess } from "@/lib/auth-access";

export default async function PortalLoginPage() {
  const access = await getCurrentUserAccess({ ensurePortalLink: true });

  if (access) {
    redirect(access.hasPortalAccess ? "/portal" : access.hasStaffAccess ? "/dashboard" : "/portal/login");
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#d9fef0,_transparent_40%),linear-gradient(135deg,_#06281d,_#0f172a_55%,_#0b1120)] px-6 py-12 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-6xl items-center gap-12">
        <section className="hidden flex-1 lg:block">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-emerald-300">
            Patient Portal
          </p>
          <h1 className="mt-6 max-w-2xl text-6xl font-semibold tracking-tight text-white">
            Access balances, statements, and payment plans from a dedicated patient login.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
            Patients use a portal-specific account flow. Staff users should sign in through the
            SmartRCM workspace instead of the patient portal.
          </p>
          <div className="mt-10 flex gap-4 text-sm">
            <Link
              href="/login"
              className="rounded-full border border-white/15 px-5 py-3 font-semibold text-white transition hover:border-emerald-300 hover:text-emerald-200"
            >
              Staff sign in
            </Link>
            <Link
              href="/"
              className="rounded-full border border-white/15 px-5 py-3 font-semibold text-white transition hover:border-white/40"
            >
              Back to home
            </Link>
          </div>
        </section>

        <section className="flex flex-1 justify-center">
          <AuthForm audience="patient" signInRedirectPath="/portal" />
        </section>
      </div>
    </main>
  );
}
