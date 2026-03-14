import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUserAccess } from "@/lib/auth-access";

export default async function LoginPage() {
  const access = await getCurrentUserAccess({ bootstrapStaff: true });

  if (access) {
    redirect(access.hasStaffAccess ? "/dashboard" : access.hasPortalAccess ? "/portal" : "/login");
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#dff7fb,_transparent_38%),linear-gradient(135deg,_#071b2a,_#0f172a_50%,_#111827)] px-6 py-12 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-6xl items-center gap-12">
        <section className="hidden flex-1 lg:block">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-cyan-300">
            Revenue Cycle Management
          </p>
          <h1 className="mt-6 max-w-2xl text-6xl font-semibold tracking-tight text-white">
            Secure access for the teams managing claims, patient balances, and billing follow-up.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
            Sign in to the staff workspace to review queues, post payments, and keep the revenue cycle moving without losing operational context.
          </p>
          <div className="mt-10 grid max-w-xl grid-cols-2 gap-4 text-sm">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="font-semibold text-white">Claims operations</p>
              <p className="mt-2 text-slate-300">
                Keep review, submission, denials, and payer follow-up inside one connected workflow.
              </p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="font-semibold text-white">Patient finance</p>
              <p className="mt-2 text-slate-300">
                Move from statement issuance to payment plans and collections without breaking account history.
              </p>
            </div>
          </div>
        </section>

        <section className="flex flex-1 justify-center">
          <AuthForm audience="staff" signInRedirectPath="/dashboard" />
        </section>
      </div>
    </main>
  );
}
