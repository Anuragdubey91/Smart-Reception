import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isServiceRoleConfigured } from "@/lib/supabase/config";
import { calculateAvailableSlots, type AvailabilitySlot } from "./strategies";
import type {
  BookingRecord,
  BookingSource,
  BusinessCategory,
} from "@/types/domain";
import { dispatchNotification } from "@/lib/notifications/service";

export interface CheckAvailabilityParams {
  businessId: string;
  date: string;
  checkOutDate?: string;
  resourceId?: string | null;
  serviceIds?: string[];
  partySize?: number;
}

export interface CreateHoldParams {
  businessId: string;
  resourceId: string | null;
  startAt: string;
  endAt: string;
  partySize?: number;
  customerPhone?: string | null;
  ttlMinutes?: number;
}

export interface CreateBookingParams {
  businessId: string;
  resourceId?: string | null;
  staffId?: string | null;
  source: BookingSource;
  startAt: string;
  endAt: string;
  checkInDate?: string | null;
  checkOutDate?: string | null;
  partySize?: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  notes?: string | null;
  specialRequests?: string | null;
  holdToken?: string | null;
  items?: { service_id: string; quantity: number }[];
  createdBy?: string | null;
  forceStatus?: "CONFIRMED" | "PENDING" | null;
  verificationHash?: string | null;
}

export interface BookingEngineResponse<T = unknown> {
  ok: boolean;
  error?: string;
  message?: string;
  data?: T;
}

export async function getAvailabilityForBusiness(
  params: CheckAvailabilityParams
): Promise<BookingEngineResponse<{ slots: AvailabilitySlot[]; emergencyClosed: boolean; emergencyReason: string | null }>> {
  if (!isServiceRoleConfigured()) {
    return {
      ok: false,
      error: "DATABASE_NOT_CONFIGURED",
      message: "Supabase environment variables are not configured.",
    };
  }

  const supabase = createAdminSupabaseClient();

  const [bizRes, settingsRes, hoursRes, resourcesRes, servicesRes, rulesRes, exceptionsRes] =
    await Promise.all([
      supabase.from("businesses").select("*").eq("id", params.businessId).single(),
      supabase.from("business_settings").select("*").eq("business_id", params.businessId).single(),
      supabase.from("business_hours").select("*").eq("business_id", params.businessId),
      supabase.from("resources").select("*").eq("business_id", params.businessId).eq("is_active", true),
      supabase.from("services").select("*").eq("business_id", params.businessId).eq("is_active", true),
      supabase.from("availability_rules").select("*").eq("business_id", params.businessId).eq("is_active", true),
      supabase.from("availability_exceptions").select("*").eq("business_id", params.businessId),
    ]);

  if (bizRes.error || !bizRes.data) {
    return { ok: false, error: "BUSINESS_NOT_FOUND", message: "Business not found." };
  }

  const emergencyClosed = Boolean(settingsRes.data?.emergency_closed);
  const emergencyReason = settingsRes.data?.emergency_closure_reason ?? null;
  if (emergencyClosed) {
    return {
      ok: true,
      data: { slots: [], emergencyClosed: true, emergencyReason },
    };
  }

  // Expire stale holds first
  await supabase.rpc("expire_stale_booking_holds", { p_business_id: params.businessId });

  const windowStart = new Date(`${params.date}T00:00:00+05:30`);
  windowStart.setDate(windowStart.getDate() - 1);
  const windowEnd = new Date(`${params.checkOutDate || params.date}T23:59:59+05:30`);
  windowEnd.setDate(windowEnd.getDate() + 1);

  const [bookingsRes, holdsRes] = await Promise.all([
    supabase
      .from("bookings")
      .select("id, resource_id, start_at, end_at, status, party_size")
      .eq("business_id", params.businessId)
      .in("status", ["CONFIRMED", "PENDING", "HOLD"])
      .lt("start_at", windowEnd.toISOString())
      .gt("end_at", windowStart.toISOString()),
    supabase
      .from("booking_holds")
      .select("id, resource_id, start_at, end_at, expires_at, released_at, booking_id")
      .eq("business_id", params.businessId)
      .is("released_at", null)
      .is("booking_id", null)
      .gt("expires_at", new Date().toISOString()),
  ]);

  const selectedServices = (servicesRes.data ?? []).filter((s) =>
    params.serviceIds?.length ? params.serviceIds.includes(s.id) : true
  );
  const totalDuration =
    params.serviceIds?.length && selectedServices.length
      ? selectedServices.reduce((sum, s) => sum + Number(s.duration_minutes || 30), 0)
      : undefined;

  const slots = calculateAvailableSlots({
    category: bizRes.data.category as BusinessCategory,
    date: params.date,
    checkOutDate: params.checkOutDate,
    partySize: params.partySize ?? 1,
    durationMinutes: totalDuration,
    resourceId: params.resourceId ?? null,
    timezone: bizRes.data.timezone,
    emergencyClosed,
    businessHours: hoursRes.data ?? [],
    resources: resourcesRes.data ?? [],
    services: selectedServices,
    rules: rulesRes.data ?? [],
    exceptions: exceptionsRes.data ?? [],
    existingBookings: bookingsRes.data ?? [],
    activeHolds: holdsRes.data ?? [],
  });

  return {
    ok: true,
    data: { slots, emergencyClosed: false, emergencyReason: null },
  };
}

export async function createBookingHold(
  params: CreateHoldParams
): Promise<BookingEngineResponse<{ hold_id: string; hold_token: string; expires_at: string }>> {
  if (!isServiceRoleConfigured()) {
    return { ok: false, error: "DATABASE_NOT_CONFIGURED", message: "Supabase not configured." };
  }
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase.rpc("create_booking_hold_atomic", {
    p_business_id: params.businessId,
    p_resource_id: params.resourceId,
    p_start_at: params.startAt,
    p_end_at: params.endAt,
    p_party_size: params.partySize ?? 1,
    p_customer_phone: params.customerPhone ?? null,
    p_ttl_minutes: params.ttlMinutes ?? 10,
  });

  if (error) {
    return { ok: false, error: "RPC_ERROR", message: error.message };
  }

  if (!data?.ok) {
    return { ok: false, error: data?.error || "HOLD_FAILED", message: data?.message };
  }

  return {
    ok: true,
    data: {
      hold_id: data.hold_id,
      hold_token: data.hold_token,
      expires_at: data.expires_at,
    },
  };
}

export async function createOrConfirmBooking(
  params: CreateBookingParams
): Promise<BookingEngineResponse<{ booking: BookingRecord }>> {
  if (!isServiceRoleConfigured()) {
    return { ok: false, error: "DATABASE_NOT_CONFIGURED", message: "Supabase not configured." };
  }
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase.rpc("create_or_confirm_booking_atomic", {
    p_business_id: params.businessId,
    p_resource_id: params.resourceId ?? null,
    p_staff_id: params.staffId ?? null,
    p_source: params.source,
    p_start_at: params.startAt,
    p_end_at: params.endAt,
    p_check_in_date: params.checkInDate ?? null,
    p_check_out_date: params.checkOutDate ?? null,
    p_party_size: params.partySize ?? 1,
    p_customer_name: params.customerName,
    p_customer_phone: params.customerPhone,
    p_customer_email: params.customerEmail ?? null,
    p_notes: params.notes ?? null,
    p_special_requests: params.specialRequests ?? null,
    p_hold_token: params.holdToken ?? null,
    p_items: params.items ?? [],
    p_created_by: params.createdBy ?? null,
    p_force_status: params.forceStatus ?? null,
    p_verification_hash: params.verificationHash ?? null,
  });

  if (error) {
    return { ok: false, error: "RPC_ERROR", message: error.message };
  }

  if (!data?.ok) {
    return {
      ok: false,
      error: data?.error || "BOOKING_FAILED",
      message: data?.message || "Could not complete booking.",
    };
  }

  const booking = data.booking as BookingRecord;

  // Fetch business contact to dispatch real notifications
  const { data: biz } = await supabase
    .from("businesses")
    .select("name, email, phone")
    .eq("id", params.businessId)
    .single();

  const isConfirmed = booking.status === "CONFIRMED";
  const eventType = isConfirmed ? "BOOKING_CONFIRMED" : "BOOKING_PENDING_APPROVAL";

  // Notify business owner
  await dispatchNotification({
    businessId: params.businessId,
    bookingId: booking.id,
    recipientType: "OWNER",
    recipientEmail: biz?.email,
    eventType,
    title: `${isConfirmed ? "New Confirmed Booking" : "Booking Request Pending Approval"} (${booking.booking_ref})`,
    body: `${booking.customer_name} (${booking.customer_phone}) booked via ${booking.source} for ${new Date(booking.start_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}.`,
    sendEmail: Boolean(biz?.email),
  });

  // Notify customer if email present
  if (booking.customer_email) {
    await dispatchNotification({
      businessId: params.businessId,
      bookingId: booking.id,
      recipientType: "CUSTOMER",
      recipientEmail: booking.customer_email,
      recipientPhone: booking.customer_phone,
      eventType,
      title: `${biz?.name || "Smart Reception"}: Booking ${isConfirmed ? "Confirmed" : "Submitted"} (${booking.booking_ref})`,
      body: isConfirmed
        ? `Your booking reference is ${booking.booking_ref}. Scheduled for ${new Date(booking.start_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}.`
        : `Your booking request (${booking.booking_ref}) has been submitted and is awaiting business owner approval.`,
      sendEmail: true,
    });
  }

  return { ok: true, data: { booking } };
}

export async function rescheduleBooking(params: {
  businessId: string;
  bookingId: string;
  newStartAt: string;
  newEndAt: string;
  newResourceId?: string | null;
  actorId?: string | null;
  actorType?: "USER" | "AI" | "CUSTOMER" | "ADMIN";
}): Promise<BookingEngineResponse<{ booking: BookingRecord }>> {
  if (!isServiceRoleConfigured()) {
    return { ok: false, error: "DATABASE_NOT_CONFIGURED", message: "Supabase not configured." };
  }
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase.rpc("reschedule_booking_atomic", {
    p_business_id: params.businessId,
    p_booking_id: params.bookingId,
    p_new_start_at: params.newStartAt,
    p_new_end_at: params.newEndAt,
    p_new_resource_id: params.newResourceId ?? null,
    p_actor_id: params.actorId ?? null,
    p_actor_type: params.actorType ?? "USER",
  });

  if (error) {
    return { ok: false, error: "RPC_ERROR", message: error.message };
  }

  if (!data?.ok) {
    return { ok: false, error: data?.error || "RESCHEDULE_FAILED", message: data?.message };
  }

  const booking = data.booking as BookingRecord;

  await dispatchNotification({
    businessId: params.businessId,
    bookingId: booking.id,
    recipientType: "OWNER",
    eventType: "BOOKING_RESCHEDULED",
    title: `Booking Rescheduled (${booking.booking_ref})`,
    body: `${booking.customer_name}'s booking was moved to ${new Date(booking.start_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}.`,
  });

  return { ok: true, data: { booking } };
}

export async function updateBookingStatus(params: {
  businessId: string;
  bookingId: string;
  status: "CONFIRMED" | "REJECTED" | "CANCELLED" | "COMPLETED" | "NO_SHOW";
  reason?: string | null;
  actorId?: string | null;
  actorType?: "USER" | "AI" | "CUSTOMER" | "ADMIN";
}): Promise<BookingEngineResponse<{ booking: BookingRecord }>> {
  if (!isServiceRoleConfigured()) {
    return { ok: false, error: "DATABASE_NOT_CONFIGURED", message: "Supabase not configured." };
  }
  const supabase = createAdminSupabaseClient();

  const patch: Record<string, unknown> = { status: params.status };
  if (params.status === "CONFIRMED") patch.confirmed_at = new Date().toISOString();
  if (params.status === "CANCELLED" || params.status === "REJECTED") {
    patch.cancelled_at = new Date().toISOString();
    if (params.reason) patch.cancellation_reason = params.reason;
  }
  if (params.status === "COMPLETED") patch.completed_at = new Date().toISOString();

  const { data: booking, error } = await supabase
    .from("bookings")
    .update(patch)
    .eq("id", params.bookingId)
    .eq("business_id", params.businessId)
    .select("*")
    .single();

  if (error || !booking) {
    return { ok: false, error: "UPDATE_FAILED", message: error?.message || "Booking not found." };
  }

  await supabase.from("audit_logs").insert({
    business_id: params.businessId,
    actor_id: params.actorId ?? null,
    actor_type: params.actorType ?? "USER",
    action: `BOOKING_${params.status}`,
    entity_type: "booking",
    entity_id: booking.id,
    details: { booking_ref: booking.booking_ref, reason: params.reason ?? null },
  });

  const eventMap = {
    CONFIRMED: "BOOKING_CONFIRMED",
    REJECTED: "BOOKING_REJECTED",
    CANCELLED: "BOOKING_CANCELLED",
    COMPLETED: "BOOKING_CONFIRMED",
    NO_SHOW: "BOOKING_CANCELLED",
  } as const;

  await dispatchNotification({
    businessId: params.businessId,
    bookingId: booking.id,
    recipientType: "CUSTOMER",
    recipientEmail: booking.customer_email,
    recipientPhone: booking.customer_phone,
    eventType: eventMap[params.status],
    title: `Booking ${params.status} (${booking.booking_ref})`,
    body: `Your booking (${booking.booking_ref}) status is now ${params.status}.${params.reason ? ` Note: ${params.reason}` : ""}`,
    sendEmail: Boolean(booking.customer_email),
  });

  return { ok: true, data: { booking: booking as BookingRecord } };
}
