import { BaseSignOutButton } from "@/components/sign-out-button";
import { SectionNav } from "@/components/section-nav";
import { portalSections } from "@/lib/app-shell";

type PortalShellProps = {
  children: React.ReactNode;
  patientName: string;
  userEmail: string | undefined;
};

export function PortalShell({ children, patientName, userEmail }: PortalShellProps) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(224,242,254,0.9),_transparent_22%),linear-gradient(180deg,_#f8fbff,_#f2f6fb)] text-slate-950">
      <div className="flex min-h-screen w-full flex-col lg:flex-row">
        <aside className="w-full border-b border-slate-200/70 bg-white/90 p-5 shadow-[0_24px_70px_-38px_rgba(15,23,42,0.35)] backdrop-blur lg:sticky lg:top-0 lg:h-screen lg:w-[300px] lg:flex-none lg:overflow-y-auto lg:rounded-none lg:border-b-0 lg:border-r lg:p-6">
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

          <div className="mt-6 rounded-[1.5rem] border border-slate-200 bg-slate-50/90 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
              Account
            </p>
            <p className="mt-2 text-sm font-medium text-slate-900">{patientName}</p>
            <p className="mt-1 text-xs text-slate-500">{userEmail ?? "Portal user"}</p>
            <div className="mt-4">
              <BaseSignOutButton redirectTo="/portal/login" />
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
