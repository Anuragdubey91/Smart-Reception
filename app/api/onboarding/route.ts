import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";
import { generateBusinessQR, buildPublicBusinessUrl } from "@/lib/qr/generator";

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminSupabaseClient();
  if (!ctx.business) {
    return NextResponse.json({ business: null });
  }

  const [hoursRes, settingsRes, servicesRes, staffRes, resourcesRes] = await Promise.all([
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
      .from("services")
      .select("*")
      .eq("business_id", ctx.business.id)
      .order("sort_order"),
    supabase
      .from("staff")
      .select("*")
      .eq("business_id", ctx.business.id),
    supabase
      .from("resources")
      .select("*")
      .eq("business_id", ctx.business.id),
  ]);

  return NextResponse.json({
    business: ctx.business,
    hours: hoursRes.data ?? [],
    settings: settingsRes.data ?? null,
    services: servicesRes.data ?? [],
    staff: staffRes.data ?? [],
    resources: resourcesRes.data ?? [],
  });
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const supabase = createAdminSupabaseClient();
  const step = Math.min(8, Math.max(1, Number(body.step || 1)));
  let businessId = ctx.business?.id ?? null;

  // Step 1 & 2: Create or update business record
  if (!businessId) {
    const baseName = String(body.name || "My Business").trim();
    const rawSlug = slugify(String(body.slug || baseName)) || `biz-${ctx.userId.slice(0, 6)}`;

    // Ensure unique slug
    const { data: conflict } = await supabase
      .from("businesses")
      .select("id")
      .eq("slug", rawSlug)
      .maybeSingle();

    const finalSlug = conflict ? `${rawSlug}-${ctx.userId.slice(0, 4)}` : rawSlug;

    const { data: created, error: createErr } = await supabase
      .from("businesses")
      .insert({
        owner_id: ctx.userId,
        slug: finalSlug,
        name: baseName,
        category: body.category || "CLINIC",
        description: body.description || null,
        phone: body.phone || ctx.profile?.phone || null,
        email: body.email || ctx.email,
        address: body.address || null,
        city: body.city || null,
        state: body.state || null,
        logo_url: body.logo_url || null,
        status: "DRAFT",
        onboarding_step: step,
        onboarding_completed: false,
      })
      .select("*")
      .single();

    if (createErr || !created) {
      return NextResponse.json(
        { error: createErr?.message || "Failed to initialize business" },
        { status: 400 }
      );
    }

    businessId = created.id;

    // Create default owner membership, settings, subscription, and default 7-day hours
    await Promise.all([
      supabase.from("business_members").insert({
        business_id: businessId,
        user_id: ctx.userId,
        role: "OWNER",
        is_active: true,
      }),
      supabase.from("business_settings").insert({
        business_id: businessId,
      }),
      supabase.from("subscriptions").insert({
        business_id: businessId,
        plan_tier: "STARTER",
        status: "TRIAL",
      }),
      supabase.from("business_hours").insert(
        [0, 1, 2, 3, 4, 5, 6].map((d) => ({
          business_id: businessId,
          day_of_week: d,
          is_closed: d === 0,
          open_time: "09:00",
          close_time: "18:00",
        }))
      ),
    ]);
  } else {
    const updatePatch: Record<string, unknown> = {
      onboarding_step: step,
    };
    if (body.category) updatePatch.category = body.category;
    if (body.name) updatePatch.name = String(body.name).trim();
    if (body.slug) updatePatch.slug = slugify(String(body.slug));
    if (body.description !== undefined) updatePatch.description = body.description;
    if (body.phone !== undefined) updatePatch.phone = body.phone;
    if (body.email !== undefined) updatePatch.email = body.email;
    if (body.address !== undefined) updatePatch.address = body.address;
    if (body.city !== undefined) updatePatch.city = body.city;
    if (body.state !== undefined) updatePatch.state = body.state;
    if (body.logo_url !== undefined) updatePatch.logo_url = body.logo_url || null;
    if (body.complete === true) {
      updatePatch.onboarding_completed = true;
      updatePatch.status = "ACTIVE";
      updatePatch.onboarding_step = 8;
    }

    const { error: updErr } = await supabase
      .from("businesses")
      .update(updatePatch)
      .eq("id", businessId);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 400 });
    }
  }

  // Save working hours if supplied
  if (Array.isArray(body.hours) && body.hours.length > 0) {
    for (const h of body.hours) {
      await supabase
        .from("business_hours")
        .upsert(
          {
            business_id: businessId,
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

  // Save services & pricing if supplied
  if (Array.isArray(body.services)) {
    const existingIds = body.services.filter((s: { id?: string }) => s.id).map((s: { id: string }) => s.id);
    if (existingIds.length === 0) {
      await supabase.from("services").delete().eq("business_id", businessId);
    }
    for (const [idx, s] of body.services.entries()) {
      if (!s.name) continue;
      if (s.id) {
        await supabase
          .from("services")
          .update({
            name: String(s.name).trim(),
            description: s.description || null,
            duration_minutes: Number(s.duration_minutes || 30),
            price_amount: Number(s.price_amount || 0),
            booking_mode_override: s.booking_mode_override || null,
            sort_order: idx,
          })
          .eq("id", s.id)
          .eq("business_id", businessId);
      } else {
        await supabase.from("services").insert({
          business_id: businessId,
          name: String(s.name).trim(),
          description: s.description || null,
          duration_minutes: Number(s.duration_minutes || 30),
          price_amount: Number(s.price_amount || 0),
          booking_mode_override: s.booking_mode_override || null,
          sort_order: idx,
        });
      }
    }
  }

  // Save resources & staff if supplied
  if (Array.isArray(body.resources)) {
    for (const r of body.resources) {
      if (!r.name) continue;
      let staffId = r.staff_id || null;
      if (!staffId && r.createStaff) {
        const { data: newStaff } = await supabase
          .from("staff")
          .insert({
            business_id: businessId,
            name: String(r.name).trim(),
            role_title: r.role_title || r.resource_type,
            specialization: r.specialization || null,
          })
          .select("id")
          .single();
        staffId = newStaff?.id ?? null;
      }

      if (r.id) {
        await supabase
          .from("resources")
          .update({
            name: String(r.name).trim(),
            resource_type: r.resource_type || "GENERIC",
            capacity: Number(r.capacity || 1),
            quantity: Number(r.quantity || 1),
            base_price_override:
              r.base_price_override !== undefined && r.base_price_override !== null
                ? Number(r.base_price_override)
                : null,
            booking_mode_override: r.booking_mode_override || null,
            staff_id: staffId,
          })
          .eq("id", r.id)
          .eq("business_id", businessId);
      } else {
        await supabase.from("resources").insert({
          business_id: businessId,
          staff_id: staffId,
          name: String(r.name).trim(),
          resource_type: r.resource_type || "GENERIC",
          capacity: Number(r.capacity || 1),
          quantity: Number(r.quantity || 1),
          base_price_override:
            r.base_price_override !== undefined && r.base_price_override !== null
              ? Number(r.base_price_override)
              : null,
          booking_mode_override: r.booking_mode_override || null,
        });
      }
    }
  }

  // Save AI & booking confirmation settings
  if (body.settings && typeof body.settings === "object") {
    await supabase
      .from("business_settings")
      .update({
        default_booking_mode: body.settings.default_booking_mode || "AUTO_CONFIRM",
        supported_languages: Array.isArray(body.settings.supported_languages)
          ? body.settings.supported_languages
          : ["en", "hi"],
        ai_persona_name: body.settings.ai_persona_name || "Aria",
        ai_provider: body.settings.ai_provider || "GEMINI",
        ai_welcome_en: body.settings.ai_welcome_en,
        ai_welcome_hi: body.settings.ai_welcome_hi,
        ai_custom_instructions: body.settings.ai_custom_instructions || null,
      })
      .eq("business_id", businessId);
  }

  const { data: updatedBiz } = await supabase
    .from("businesses")
    .select("*")
    .eq("id", businessId)
    .single();

  const origin = new URL(request.url).origin;
  const publicUrl = updatedBiz ? buildPublicBusinessUrl(updatedBiz.slug, origin) : null;
  const qr = publicUrl ? await generateBusinessQR(publicUrl) : null;

  return NextResponse.json({
    ok: true,
    business: updatedBiz,
    publicUrl,
    qr,
  });
}
