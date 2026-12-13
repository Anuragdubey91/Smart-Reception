import { NextResponse } from "next/server";
import { canManageBookings, getAuthenticatedContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createBookingSchema } from "@/lib/validation/schemas";
import { createOrConfirmBooking } from "@/lib/booking/engine";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ctx = await getAuthenticatedContext(searchParams.get("businessId"));
  if (!ctx || !ctx.business) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminSupabaseClient();
  let query = supabase
    .from("bookings")
    .select("*, resources(name, resource_type), staff(name), booking_items(*)")
    .eq("business_id", ctx.business.id)
    .order("start_at", { ascending: false });

  const status = searchParams.get("status");
  const source = searchParams.get("source");
  const search = searchParams.get("q");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  if (status && status !== "ALL") query = query.eq("status", status);
  if (source && source !== "ALL") query = query.eq("source", source);
  if (from) query = query.gte("start_at", from);
  if (to) query = query.lte("start_at", to);
  if (search) {
    query = query.or(
      `customer_name.ilike.%${search}%,customer_phone.ilike.%${search}%,booking_ref.ilike.%${search}%`
    );
  }

  const { data, error } = await query.limit(200);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ bookings: data ?? [] });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const ctx = await getAuthenticatedContext(parsed.data.businessId);
  if (!ctx || !ctx.business || !canManageBookings(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const res = await createOrConfirmBooking({
    businessId: ctx.business.id,
    resourceId: parsed.data.resourceId ?? null,
    staffId: parsed.data.staffId ?? null,
    source: parsed.data.source,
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
    createdBy: ctx.userId,
    forceStatus: parsed.data.forceStatus ?? "CONFIRMED",
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: res.error, message: res.message },
      { status: res.error === "SLOT_CONFLICT" ? 409 : 400 }
    );
  }

  return NextResponse.json({ ok: true, booking: res.data?.booking }, { status: 201 });
}
