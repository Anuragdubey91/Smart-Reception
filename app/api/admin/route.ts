import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.profile?.is_platform_admin) {
    return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
  }

  const supabase = createAdminSupabaseClient();
  const [businesses, profiles, bookings, support, audits] = await Promise.all([
    supabase
      .from("businesses")
      .select("*, subscriptions(*), profiles!businesses_owner_id_fkey(full_name, email)")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("profiles").select("id, full_name, email, phone, is_platform_admin, created_at").limit(100),
    supabase.from("bookings").select("id, status, source, total_amount, created_at").limit(500),
    supabase.from("support_requests").select("*").order("created_at", { ascending: false }).limit(50),
    supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(50),
  ]);

  return NextResponse.json({
    businesses: businesses.data ?? [],
    profiles: profiles.data ?? [],
    bookingsSummary: bookings.data ?? [],
    supportRequests: support.data ?? [],
    auditLogs: audits.data ?? [],
  });
}

export async function PATCH(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.profile?.is_platform_admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const supabase = createAdminSupabaseClient();

  if (body?.action === "UPDATE_BUSINESS_STATUS" && body.businessId && body.status) {
    await supabase
      .from("businesses")
      .update({ status: body.status })
      .eq("id", body.businessId);
    await supabase.from("audit_logs").insert({
      business_id: body.businessId,
      actor_id: ctx.userId,
      actor_type: "ADMIN",
      action: "ADMIN_BUSINESS_STATUS_UPDATED",
      entity_type: "business",
      entity_id: body.businessId,
      details: { status: body.status },
    });
    return NextResponse.json({ ok: true });
  }

  if (body?.action === "UPDATE_SUBSCRIPTION" && body.businessId && body.planTier) {
    const limits: Record<string, number> = {
      STARTER: 500,
      GROWTH: 2500,
      PRO: 10000,
      ENTERPRISE: 100000,
    };
    await supabase
      .from("subscriptions")
      .update({
        plan_tier: body.planTier,
        status: body.subStatus || "ACTIVE",
        monthly_ai_limit: limits[body.planTier] ?? 500,
      })
      .eq("business_id", body.businessId);
    return NextResponse.json({ ok: true });
  }

  if (body?.action === "UPDATE_SUPPORT" && body.supportId && body.status) {
    await supabase
      .from("support_requests")
      .update({ status: body.status, admin_notes: body.adminNotes ?? null })
      .eq("id", body.supportId);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid admin action" }, { status: 400 });
}
