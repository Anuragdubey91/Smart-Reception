import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isServiceRoleConfigured } from "@/lib/supabase/config";
import { getAvailabilityForBusiness } from "@/lib/booking/engine";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const { slug } = await params;
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") || new Date().toISOString().slice(0, 10);
  const checkOutDate = searchParams.get("checkOutDate") || undefined;
  const resourceId = searchParams.get("resourceId") || undefined;
  const serviceId = searchParams.get("serviceId") || undefined;
  const partySize = Number(searchParams.get("partySize") || 1);

  const supabase = createAdminSupabaseClient();
  const { data: biz } = await supabase
    .from("businesses")
    .select("id, status")
    .eq("slug", slug)
    .single();

  if (!biz || biz.status !== "ACTIVE") {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  const res = await getAvailabilityForBusiness({
    businessId: biz.id,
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
