import { SignOutButton } from "@/components/sign-out-button";
import { SectionNav } from "@/components/section-nav";
import { portalSections } from "@/lib/app-shell";

type PortalShellProps = {
  children: React.ReactNode;
  userEmail: string | undefined;
};

export function PortalShell({ children, userEmail }: PortalShellProps) {
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,_#f8fbff,_#f6f7fb)] text-slate-950">
      <div className="mx-auto flex min-h-screen max-w-[1400px] flex-col gap-6 p-4 lg:flex-row lg:p-6">
        <aside className="w-full rounded-[2rem] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-950/5 lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] lg:w-[280px] lg:flex-none">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-700">
            SmartRCM Portal
          </p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">Billing overview</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            View balances, statements, documents, and payment plan details.
          </p>

          <div className="mt-6">
            <SectionNav sections={portalSections} />
          </div>

          <div className="mt-6 rounded-[1.5rem] bg-slate-50 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
              Account
            </p>
            <p className="mt-2 text-sm font-medium text-slate-900">{userEmail ?? "Portal user"}</p>
            <div className="mt-4">
              <SignOutButton />
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
