import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isServiceRoleConfigured } from "@/lib/supabase/config";
import {
  createOrConfirmBooking,
  rescheduleBooking,
  updateBookingStatus,
} from "@/lib/booking/engine";
import { checkRateLimit } from "@/lib/rate-limit";

function verifyPhone(storedPhone: string, provided: string): boolean {
  const cleanStored = storedPhone.replace(/\D/g, "");
  const cleanProvided = provided.replace(/\D/g, "");
  if (cleanProvided.length < 4 || cleanStored.length < 4) return false;
  return (
    cleanStored === cleanProvided ||
    cleanStored.endsWith(cleanProvided) ||
    cleanProvided.endsWith(cleanStored)
  );
}

/**
 * Public booking creation (WEBSITE source) & customer-verified lookup/modify.
 * Never exposes customer lists; requires exact bookingRef + phone verification.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const ip = request.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`pub_book:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const { slug } = await params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const supabase = createAdminSupabaseClient();
  const { data: biz } = await supabase
    .from("businesses")
    .select("id, status")
    .eq("slug", slug)
    .single();

  if (!biz || biz.status !== "ACTIVE") {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  const action = String(body.action || "CREATE");

  if (action === "LOOKUP") {
    const ref = String(body.bookingRef || "").trim().toUpperCase();
    const phone = String(body.phone || "").trim();
    if (!ref || !phone) {
      return NextResponse.json(
        { error: "Booking reference and phone verification are required." },
        { status: 400 }
      );
    }

    const { data: booking } = await supabase
      .from("bookings")
      .select(
        "id, booking_ref, status, start_at, end_at, check_in_date, check_out_date, party_size, total_amount, currency, customer_name, customer_phone, resource_id, resources(name)"
      )
      .eq("business_id", biz.id)
      .eq("booking_ref", ref)
      .single();

    if (!booking || !verifyPhone(booking.customer_phone, phone)) {
      return NextResponse.json(
        { error: "No matching booking found for that reference and phone number." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      booking: {
        id: booking.id,
        booking_ref: booking.booking_ref,
        status: booking.status,
        start_at: booking.start_at,
        end_at: booking.end_at,
        check_in_date: booking.check_in_date,
        check_out_date: booking.check_out_date,
        party_size: booking.party_size,
        total_amount: booking.total_amount,
        currency: booking.currency,
        customer_name: booking.customer_name,
        resource_id: booking.resource_id,
        resource_name:
          (booking.resources as unknown as { name?: string } | null)?.name ?? null,
      },
    });
  }

  if (action === "CANCEL") {
    const ref = String(body.bookingRef || "").trim().toUpperCase();
    const phone = String(body.phone || "").trim();
    const { data: booking } = await supabase
      .from("bookings")
      .select("id, customer_phone, status")
      .eq("business_id", biz.id)
      .eq("booking_ref", ref)
      .single();

    if (!booking || !verifyPhone(booking.customer_phone, phone)) {
      return NextResponse.json({ error: "Verification failed" }, { status: 403 });
    }

    const res = await updateBookingStatus({
      businessId: biz.id,
      bookingId: booking.id,
      status: "CANCELLED",
      reason: body.reason || "Cancelled by customer on public portal",
      actorType: "CUSTOMER",
    });

    return res.ok
      ? NextResponse.json({ ok: true, booking: res.data?.booking })
      : NextResponse.json({ error: res.message }, { status: 400 });
  }

  if (action === "RESCHEDULE") {
    const ref = String(body.bookingRef || "").trim().toUpperCase();
    const phone = String(body.phone || "").trim();
    const { data: booking } = await supabase
      .from("bookings")
      .select("id, customer_phone")
      .eq("business_id", biz.id)
      .eq("booking_ref", ref)
      .single();

    if (!booking || !verifyPhone(booking.customer_phone, phone)) {
      return NextResponse.json({ error: "Verification failed" }, { status: 403 });
    }

    const res = await rescheduleBooking({
      businessId: biz.id,
      bookingId: booking.id,
      newStartAt: body.newStartAt,
      newEndAt: body.newEndAt,
      newResourceId: body.newResourceId ?? null,
      actorType: "CUSTOMER",
    });

    return res.ok
      ? NextResponse.json({ ok: true, booking: res.data?.booking })
      : NextResponse.json(
          { error: res.message },
          { status: res.error === "SLOT_CONFLICT" ? 409 : 400 }
        );
  }

  // CREATE public website booking
  if (!body.customerName || !body.customerPhone || !body.startAt || !body.endAt) {
    return NextResponse.json(
      { error: "Customer name, phone, and time slot are required." },
      { status: 400 }
    );
  }

  const res = await createOrConfirmBooking({
    businessId: biz.id,
    resourceId: body.resourceId ?? null,
    source: "WEBSITE",
    startAt: body.startAt,
    endAt: body.endAt,
    checkInDate: body.checkInDate ?? null,
    checkOutDate: body.checkOutDate ?? null,
    partySize: Number(body.partySize || 1),
    customerName: String(body.customerName),
    customerPhone: String(body.customerPhone),
    customerEmail: body.customerEmail || null,
    specialRequests: body.specialRequests || null,
    items: Array.isArray(body.items) ? body.items : [],
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: res.error, message: res.message },
      { status: res.error === "SLOT_CONFLICT" ? 409 : 400 }
    );
  }

  return NextResponse.json({ ok: true, booking: res.data?.booking }, { status: 201 });
}
