import { createClient } from "@/lib/supabase/server";

export const APP_ROLES = [
  "platform_admin",
  "practice_admin",
  "billing_manager",
  "staff",
  "patient",
] as const;

export type AppRole = (typeof APP_ROLES)[number];

export type AuthAccess = {
  user: {
    id: string;
    email: string | null;
    user_metadata: Record<string, unknown>;
  };
  fullName: string;
  role: AppRole;
  hasStaffAccess: boolean;
  hasPortalAccess: boolean;
  hasPracticeMembership: boolean;
  hasPortalLink: boolean;
  defaultPath: string;
};

type GetCurrentUserAccessOptions = {
  bootstrapStaff?: boolean;
  ensurePortalLink?: boolean;
};

export function normalizeAppRole(value: unknown): AppRole | null {
  if (typeof value !== "string") {
    return null;
  }

  return APP_ROLES.includes(value as AppRole) ? (value as AppRole) : null;
}

export function isStaffRole(role: AppRole) {
  return role !== "patient";
}

export async function getCurrentUserAccess(
  options: GetCurrentUserAccessOptions = {},
): Promise<AuthAccess | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const currentUser = user;

  async function loadLinkedAccess() {
    const [{ data: profile, error: profileError }, { data: membership, error: membershipError }, { data: portalAccount, error: portalError }] =
      await Promise.all([
        supabase.from("profiles").select("full_name, system_role").eq("id", currentUser.id).maybeSingle(),
        supabase
          .from("practice_memberships")
          .select("practice_id, role")
          .eq("user_id", currentUser.id)
          .eq("status", "active")
          .limit(1)
          .maybeSingle(),
        supabase
          .from("patient_portal_accounts")
          .select("patient_id")
          .eq("auth_user_id", currentUser.id)
          .limit(1)
          .maybeSingle(),
      ]);

    if (profileError) {
      throw new Error(profileError.message);
    }

    if (membershipError) {
      throw new Error(membershipError.message);
    }

    if (portalError) {
      throw new Error(portalError.message);
    }

    return {
      profile,
      membership,
      portalAccount,
    };
  }

  let linked = await loadLinkedAccess();

  const metadataRole =
    normalizeAppRole((currentUser.user_metadata as Record<string, unknown> | undefined)?.app_role) ??
    "billing_manager";
  const resolvedRole = normalizeAppRole(linked.profile?.system_role) ?? metadataRole;

  if (options.bootstrapStaff && isStaffRole(resolvedRole) && !linked.membership) {
      const { error } = await supabase.rpc("ensure_current_user_staff_context");

    if (error) {
      throw new Error(error.message);
    }

    linked = await loadLinkedAccess();
  }

  if (options.ensurePortalLink && !linked.portalAccount) {
    const { error } = await supabase.rpc("ensure_current_user_portal_context");

    if (!error) {
      linked = await loadLinkedAccess();
    }
  }

  const hasPracticeMembership = Boolean(linked.membership);
  const hasPortalLink = Boolean(linked.portalAccount);
  const hasStaffAccess = isStaffRole(resolvedRole) && hasPracticeMembership;
  const hasPortalAccess = resolvedRole === "patient" || hasPortalLink;
  const defaultPath = hasStaffAccess ? "/dashboard" : hasPortalAccess ? "/portal" : "/login";

  return {
    user: {
      id: currentUser.id,
      email: currentUser.email ?? null,
      user_metadata: (currentUser.user_metadata as Record<string, unknown> | undefined) ?? {},
    },
    fullName:
      linked.profile?.full_name ??
      (typeof currentUser.user_metadata?.full_name === "string"
        ? currentUser.user_metadata.full_name
        : null) ??
      currentUser.email ??
      "SmartRCM User",
    role: resolvedRole,
    hasStaffAccess,
    hasPortalAccess,
    hasPracticeMembership,
    hasPortalLink,
    defaultPath,
  };
}
