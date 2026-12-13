import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { CalendarView } from "@/components/booking/calendar-view";
import type { BusinessCategory, ResourceItem, ServiceItem } from "@/types/domain";

async function CalendarPageInner() {
  const { configured, ctx, db } = await requireDashboardContext();
  if (!configured || !ctx?.business || !db) return null;

  const [resourcesRes, servicesRes] = await Promise.all([
    db.from("resources").select("*").eq("business_id", ctx.business.id).eq("is_active", true),
    db.from("services").select("*").eq("business_id", ctx.business.id).eq("is_active", true),
  ]);

  return (
    <CalendarView
      businessId={ctx.business.id}
      category={ctx.business.category as BusinessCategory}
      resources={(resourcesRes.data ?? []) as ResourceItem[]}
      services={(servicesRes.data ?? []) as ServiceItem[]}
    />
  );
}

export default function DashboardCalendarPage() {
  return (
    <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading calendar...</div>}>
      <CalendarPageInner />
    </Suspense>
  );
}
