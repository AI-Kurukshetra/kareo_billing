import { redirect } from "next/navigation";
import { StaffShell } from "@/components/staff-shell";
import { getCurrentUserAccess } from "@/lib/auth-access";

export default async function StaffLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const access = await getCurrentUserAccess({ bootstrapStaff: true });

  if (!access) {
    redirect("/login");
  }

  if (!access.hasStaffAccess) {
    redirect(access.hasPortalAccess ? "/portal" : "/login");
  }

  return (
    <StaffShell
      userEmail={access.user.email ?? undefined}
      roleLabel={access.role.replaceAll("_", " ")}
    >
      {children}
    </StaffShell>
  );
}
