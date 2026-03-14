import { redirect } from "next/navigation";
import { PortalShell } from "@/components/portal-shell";
import { getCurrentUserAccess } from "@/lib/auth-access";
import { getPortalContext } from "@/lib/portal-data";

export default async function PortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const access = await getCurrentUserAccess({ ensurePortalLink: true });

  if (!access) {
    redirect("/portal/login");
  }

  if (!access.hasPortalAccess) {
    redirect(access.hasStaffAccess ? "/dashboard" : "/portal/login");
  }

  const context = await getPortalContext();

  return (
    <PortalShell
      patientName={context.patientName}
      userEmail={context.patientEmail ?? undefined}
    >
      {children}
    </PortalShell>
  );
}
