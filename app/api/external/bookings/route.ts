import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isServiceRoleConfigured } from "@/lib/supabase/config";
import { createBookingSchema } from "@/lib/validation/schemas";
import { createOrConfirmBooking } from "@/lib/booking/engine";

/**
 * External & WhatsApp booking ingestion endpoint.
 * Routes through the exact same atomic booking engine and conflict prevention
 * as AI and manual dashboard bookings.
 */
export async function POST(request: Request) {
  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const webhookSecret = request.headers.get("x-webhook-secret");
  if (!webhookSecret) {
    return NextResponse.json({ error: "Missing x-webhook-secret header" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = createAdminSupabaseClient();
  const { data: extSource } = await supabase
    .from("external_sources")
    .select("id")
    .eq("business_id", parsed.data.businessId)
    .eq("webhook_secret", webhookSecret)
    .eq("is_active", true)
    .maybeSingle();

  if (!extSource) {
    return NextResponse.json({ error: "Unauthorized external source" }, { status: 403 });
  }

  const res = await createOrConfirmBooking({
    businessId: parsed.data.businessId,
    resourceId: parsed.data.resourceId ?? null,
    staffId: parsed.data.staffId ?? null,
    source: parsed.data.source === "WHATSAPP" ? "WHATSAPP" : "EXTERNAL",
    startAt: parsed.data.startAt,
    endAt: parsed.data.endAt,
    checkInDate: parsed.data.checkInDate ?? null,
    checkOutDate: parsed.data.checkOutDate ?? null,
    partySize: parsed.data.partySize,
    customerName: parsed.data.customerName,
    customerPhone: parsed.data.customerPhone,
    customerEmail: parsed.data.customerEmail || null,
    notes: parsed.data.notes ?? null,
    specialRequests: parsed.data.specialRequests ?? null,
    items: parsed.data.items,
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error, message: res.message }, { status: 409 });
  }

  await supabase
    .from("external_sources")
    .update({ last_synced_at: new Date().toISOString() })
    .eq("id", extSource.id);

  return NextResponse.json({ ok: true, booking: res.data?.booking }, { status: 201 });
}
