import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getAvailabilityForBusiness } from "@/lib/booking/engine";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ctx = await getAuthenticatedContext(searchParams.get("businessId"));
  if (!ctx || !ctx.business) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const date = searchParams.get("date") || new Date().toISOString().slice(0, 10);
  const checkOutDate = searchParams.get("checkOutDate") || undefined;
  const resourceId = searchParams.get("resourceId") || undefined;
  const serviceId = searchParams.get("serviceId") || undefined;
  const partySize = Number(searchParams.get("partySize") || 1);

  const res = await getAvailabilityForBusiness({
    businessId: ctx.business.id,
    date,
    checkOutDate,
    resourceId,
    serviceIds: serviceId ? [serviceId] : undefined,
    partySize,
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error, message: res.message }, { status: 400 });
  }

  return NextResponse.json(res.data);
}
