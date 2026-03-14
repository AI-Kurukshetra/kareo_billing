import { SignOutButton } from "@/components/sign-out-button";
import { SectionNav } from "@/components/section-nav";
import { staffSections } from "@/lib/app-shell";

type StaffShellProps = {
  children: React.ReactNode;
  userEmail: string | undefined;
};

export function StaffShell({ children, userEmail }: StaffShellProps) {
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,_#f8fafc,_#eef4ff)] text-slate-950">
      <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col gap-6 p-4 lg:flex-row lg:p-6">
        <aside className="w-full rounded-[2rem] bg-slate-950 p-6 text-white shadow-2xl shadow-slate-950/10 lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] lg:w-[300px] lg:flex-none">
          <div className="rounded-[1.5rem] border border-white/10 bg-white/5 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-300">
              SmartRCM Pro
            </p>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight">
              Revenue cycle workspace
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Claims, denials, payments, and patient finance in one operating console.
            </p>
          </div>

          <div className="mt-6">
            <SectionNav sections={staffSections} />
          </div>

          <div className="mt-6 rounded-[1.5rem] border border-white/10 bg-white/5 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-400">
              Signed in
            </p>
            <p className="mt-2 text-sm font-medium text-white">{userEmail ?? "Unknown user"}</p>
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
