import { redirect } from "next/navigation";
import { StaffShell } from "@/components/staff-shell";
import { createClient } from "@/lib/supabase/server";

export default async function StaffLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return <StaffShell userEmail={user.email}>{children}</StaffShell>;
}
