import { NextResponse } from "next/server";
import { canManageBookings, getAuthenticatedContext } from "@/lib/auth/session";
import { rescheduleBooking, updateBookingStatus } from "@/lib/booking/engine";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const ctx = await getAuthenticatedContext(body.businessId);
  if (!ctx || !ctx.business || !canManageBookings(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (body.action === "RESCHEDULE") {
    const res = await rescheduleBooking({
      businessId: ctx.business.id,
      bookingId: id,
      newStartAt: body.newStartAt,
      newEndAt: body.newEndAt,
      newResourceId: body.newResourceId ?? null,
      actorId: ctx.userId,
      actorType: "USER",
    });
    if (!res.ok) {
      return NextResponse.json(
        { error: res.error, message: res.message },
        { status: res.error === "SLOT_CONFLICT" ? 409 : 400 }
      );
    }
    return NextResponse.json({ ok: true, booking: res.data?.booking });
  }

  const allowedStatuses = ["CONFIRMED", "REJECTED", "CANCELLED", "COMPLETED", "NO_SHOW"];
  if (!allowedStatuses.includes(body.status)) {
    return NextResponse.json({ error: "Unsupported status action" }, { status: 400 });
  }

  const res = await updateBookingStatus({
    businessId: ctx.business.id,
    bookingId: id,
    status: body.status,
    reason: body.reason ?? null,
    actorId: ctx.userId,
    actorType: "USER",
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error, message: res.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, booking: res.data?.booking });
}
