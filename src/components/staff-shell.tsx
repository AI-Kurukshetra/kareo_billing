import { BaseSignOutButton } from "@/components/sign-out-button";
import { SectionNav } from "@/components/section-nav";
import { staffSections } from "@/lib/app-shell";

type StaffShellProps = {
  children: React.ReactNode;
  userEmail: string | undefined;
  roleLabel?: string;
};

export function StaffShell({ children, userEmail, roleLabel }: StaffShellProps) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(207,250,254,0.9),_transparent_20%),radial-gradient(circle_at_top_right,_rgba(191,219,254,0.7),_transparent_24%),linear-gradient(180deg,_#f4f7fb,_#eef4ff_45%,_#f8fafc)] text-slate-950">
      <div className="flex min-h-screen w-full flex-col lg:flex-row">
        <aside className="w-full bg-[linear-gradient(180deg,_#071827,_#0f172a_58%,_#18263d)] p-5 text-white shadow-[0_30px_80px_-42px_rgba(15,23,42,0.9)] lg:sticky lg:top-0 lg:h-screen lg:w-[320px] lg:flex-none lg:overflow-y-auto lg:rounded-none lg:p-6">
          <div className="rounded-[1.5rem] border border-white/10 bg-white/6 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-300">
              SmartRCM
            </p>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight">
              Revenue operations
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Claims, denials, payments, and patient finance in one operational workspace.
            </p>
          </div>

          <div className="mt-6">
            <SectionNav sections={staffSections} />
          </div>

          <div className="mt-6 rounded-[1.5rem] border border-white/10 bg-white/5 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-400">
              Workspace pulse
            </p>
            <div className="mt-4 grid gap-3">
              <div className="rounded-2xl border border-white/8 bg-white/5 px-4 py-3">
                <p className="text-sm font-semibold text-white">Priority queue</p>
                <p className="mt-1 text-sm text-slate-300">Claims review, denial recovery, and patient A/R follow-up are active.</p>
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/5 px-4 py-3">
                <p className="text-sm font-semibold text-white">Team cadence</p>
                <p className="mt-1 text-sm text-slate-300">Use the right-side activity feed on each page to pick the next best action.</p>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-[1.5rem] border border-white/10 bg-white/5 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-400">
              Signed in
            </p>
            <p className="mt-2 text-sm font-medium text-white">{userEmail ?? "Unknown user"}</p>
            {roleLabel ? (
              <p className="mt-1 text-xs uppercase tracking-[0.22em] text-cyan-300">
                {roleLabel}
              </p>
            ) : null}
            <div className="mt-4">
              <BaseSignOutButton redirectTo="/login" />
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
