import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { BookingsManager } from "@/components/booking/bookings-manager";
import type { BusinessCategory, ResourceItem, ServiceItem } from "@/types/domain";

async function BookingsPageInner({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { configured, ctx, db } = await requireDashboardContext();
  if (!configured || !ctx?.business || !db) return null;

  const sp = await searchParams;
  const [resourcesRes, servicesRes] = await Promise.all([
    db.from("resources").select("*").eq("business_id", ctx.business.id).eq("is_active", true),
    db.from("services").select("*").eq("business_id", ctx.business.id).eq("is_active", true),
  ]);

  return (
    <BookingsManager
      businessId={ctx.business.id}
      category={ctx.business.category as BusinessCategory}
      resources={(resourcesRes.data ?? []) as ResourceItem[]}
      services={(servicesRes.data ?? []) as ServiceItem[]}
      openNewInitially={sp.new === "1"}
    />
  );
}

export default function DashboardBookingsPage(props: {
  searchParams: Promise<{ new?: string }>;
}) {
  return (
    <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading bookings...</div>}>
      <BookingsPageInner searchParams={props.searchParams} />
    </Suspense>
  );
}
