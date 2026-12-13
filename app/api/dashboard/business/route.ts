import { NextResponse } from "next/server";
import { canManageCatalog, getAuthenticatedContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ctx = await getAuthenticatedContext(searchParams.get("businessId"));
  if (!ctx || !ctx.business) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminSupabaseClient();
  const [hours, settings, subscription] = await Promise.all([
    supabase
      .from("business_hours")
      .select("*")
      .eq("business_id", ctx.business.id)
      .order("day_of_week"),
    supabase
      .from("business_settings")
      .select("*")
      .eq("business_id", ctx.business.id)
      .single(),
    supabase
      .from("subscriptions")
      .select("*")
      .eq("business_id", ctx.business.id)
      .single(),
  ]);

  return NextResponse.json({
    business: ctx.business,
    hours: hours.data ?? [],
    settings: settings.data ?? null,
    subscription: subscription.data ?? null,
  });
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const ctx = await getAuthenticatedContext(body?.businessId);
  if (!ctx || !ctx.business || !canManageCatalog(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminSupabaseClient();

  if (body.profile) {
    const p = body.profile;
    const patch: Record<string, unknown> = {};
    if (p.name) patch.name = String(p.name).trim();
    if (p.slug) patch.slug = slugify(String(p.slug));
    if (p.category) patch.category = p.category;
    if (p.description !== undefined) patch.description = p.description;
    if (p.phone !== undefined) patch.phone = p.phone;
    if (p.email !== undefined) patch.email = p.email;
    if (p.address !== undefined) patch.address = p.address;
    if (p.city !== undefined) patch.city = p.city;
    if (p.state !== undefined) patch.state = p.state;
    if (p.logo_url !== undefined) patch.logo_url = p.logo_url || null;
    if (p.website_url !== undefined) patch.website_url = p.website_url || null;
    if (p.status && ["ACTIVE", "DRAFT"].includes(p.status)) patch.status = p.status;

    const { error } = await supabase
      .from("businesses")
      .update(patch)
      .eq("id", ctx.business.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (Array.isArray(body.hours)) {
    for (const h of body.hours) {
      await supabase.from("business_hours").upsert(
        {
          business_id: ctx.business.id,
          day_of_week: Number(h.day_of_week),
          is_closed: Boolean(h.is_closed),
          open_time: h.open_time || "09:00",
          close_time: h.close_time || "18:00",
          break_start: h.break_start || null,
          break_end: h.break_end || null,
        },
        { onConflict: "business_id,day_of_week" }
      );
    }
  }

  if (body.settings) {
    const s = body.settings;
    const { error } = await supabase
      .from("business_settings")
      .update({
        default_booking_mode: s.default_booking_mode,
        supported_languages: s.supported_languages,
        default_language: s.default_language,
        ai_enabled: s.ai_enabled,
        ai_provider: s.ai_provider,
        ai_persona_name: s.ai_persona_name,
        ai_welcome_en: s.ai_welcome_en,
        ai_welcome_hi: s.ai_welcome_hi,
        ai_custom_instructions: s.ai_custom_instructions,
        emergency_closed: Boolean(s.emergency_closed),
        emergency_closure_reason: s.emergency_closure_reason || null,
        hold_ttl_minutes: Number(s.hold_ttl_minutes || 10),
        currency: s.currency || "INR",
        whatsapp_enabled: Boolean(s.whatsapp_enabled),
        email_notifications_enabled: Boolean(s.email_notifications_enabled),
      })
      .eq("business_id", ctx.business.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (body.subscriptionPlan) {
    const tierLimits: Record<string, number> = {
      STARTER: 500,
      GROWTH: 2500,
      PRO: 10000,
      ENTERPRISE: 100000,
    };
    const tier = String(body.subscriptionPlan);
    if (tierLimits[tier]) {
      await supabase
        .from("subscriptions")
        .update({
          plan_tier: tier,
          status: "ACTIVE",
          monthly_ai_limit: tierLimits[tier],
        })
        .eq("business_id", ctx.business.id);
    }
  }

  return NextResponse.json({ ok: true });
}
