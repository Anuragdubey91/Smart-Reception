import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured, isServiceRoleConfigured } from "@/lib/supabase/config";
import type { Business, MemberRole, Profile } from "@/types/domain";

export interface AuthenticatedContext {
  userId: string;
  email: string;
  profile: Profile | null;
  business: Business | null;
  role: MemberRole | null;
}

export async function getAuthenticatedContext(
  requestedBusinessId?: string | null
): Promise<AuthenticatedContext | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const db = isServiceRoleConfigured() ? createAdminSupabaseClient() : supabase;

  const { data: profile } = await db
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  // Find businesses owned by user or where user is active member
  const { data: owned } = await db
    .from("businesses")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true });

  const { data: memberships } = await db
    .from("business_members")
    .select("business_id, role, businesses(*)")
    .eq("user_id", user.id)
    .eq("is_active", true);

  let selectedBusiness: Business | null = null;
  let selectedRole: MemberRole | null = null;

  if (requestedBusinessId) {
    const ownedMatch = (owned ?? []).find((b) => b.id === requestedBusinessId);
    if (ownedMatch) {
      selectedBusiness = ownedMatch as Business;
      selectedRole = "OWNER";
    } else {
      const memMatch = (memberships ?? []).find(
        (m) => m.business_id === requestedBusinessId
      );
      if (memMatch && memMatch.businesses) {
        selectedBusiness = memMatch.businesses as unknown as Business;
        selectedRole = memMatch.role as MemberRole;
      }
    }
  } else if (owned && owned.length > 0) {
    selectedBusiness = owned[0] as Business;
    selectedRole = "OWNER";
  } else if (memberships && memberships.length > 0 && memberships[0].businesses) {
    selectedBusiness = memberships[0].businesses as unknown as Business;
    selectedRole = memberships[0].role as MemberRole;
  }

  return {
    userId: user.id,
    email: user.email || "",
    profile: (profile as Profile) ?? null,
    business: selectedBusiness,
    role: selectedRole,
  };
}

export function canManageCatalog(role: MemberRole | null): boolean {
  return role === "OWNER" || role === "ADMIN" || role === "MANAGER";
}

export function canManageBookings(role: MemberRole | null): boolean {
  return (
    role === "OWNER" ||
    role === "ADMIN" ||
    role === "MANAGER" ||
    role === "RECEPTIONIST" ||
    role === "STAFF"
  );
}
