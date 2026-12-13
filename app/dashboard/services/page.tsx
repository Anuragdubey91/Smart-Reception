import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { ServicesManager } from "@/components/dashboard/catalog-crud";
import type { ServiceItem } from "@/types/domain";

async function Inner() {
  const { configured, ctx, db } = await requireDashboardContext();
  if (!configured || !ctx?.business || !db) return null;
  const { data } = await db.from("services").select("*").eq("business_id", ctx.business.id).order("sort_order");
  return <ServicesManager businessId={ctx.business.id} initialServices={(data ?? []) as ServiceItem[]} />;
}

export default function ServicesPage() {
  return <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading services...</div>}><Inner /></Suspense>;
}
