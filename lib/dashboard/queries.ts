import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isServiceRoleConfigured } from "@/lib/supabase/config";

export async function requireDashboardContext() {
  if (!isServiceRoleConfigured()) {
    return {
      configured: false as const,
      ctx: null,
      db: null,
    };
  }

  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login");
  }

  if (!ctx.business) {
    redirect("/onboarding");
  }

  const db = createAdminSupabaseClient();
  return {
    configured: true as const,
    ctx,
    db,
  };
}
