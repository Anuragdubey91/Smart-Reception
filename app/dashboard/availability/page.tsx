import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { AvailabilityManager } from "@/components/dashboard/catalog-crud";
import type { AvailabilityException, AvailabilityRule, ResourceItem } from "@/types/domain";

async function Inner() {
  const { configured, ctx, db } = await requireDashboardContext();
  if (!configured || !ctx?.business || !db) return null;
  const [resData, rulesData, exData] = await Promise.all([
    db.from("resources").select("*").eq("business_id", ctx.business.id),
    db.from("availability_rules").select("*").eq("business_id", ctx.business.id).order("day_of_week"),
    db.from("availability_exceptions").select("*").eq("business_id", ctx.business.id).order("exception_date"),
  ]);
  return (
    <AvailabilityManager
      businessId={ctx.business.id}
      resources={(resData.data ?? []) as ResourceItem[]}
      initialRules={(rulesData.data ?? []) as AvailabilityRule[]}
      initialExceptions={(exData.data ?? []) as AvailabilityException[]}
    />
  );
}

export default function AvailabilityPage() {
  return <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading availability...</div>}><Inner /></Suspense>;
}
