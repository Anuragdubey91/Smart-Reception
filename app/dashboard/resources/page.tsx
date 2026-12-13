import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { ResourcesManager } from "@/components/dashboard/catalog-crud";
import type { ResourceItem, StaffMember } from "@/types/domain";

async function Inner() {
  const { configured, ctx, db } = await requireDashboardContext();
  if (!configured || !ctx?.business || !db) return null;
  const [resData, staffData] = await Promise.all([
    db.from("resources").select("*").eq("business_id", ctx.business.id).order("created_at"),
    db.from("staff").select("*").eq("business_id", ctx.business.id).order("created_at"),
  ]);
  return (
    <ResourcesManager
      businessId={ctx.business.id}
      initialResources={(resData.data ?? []) as ResourceItem[]}
      staff={(staffData.data ?? []) as StaffMember[]}
    />
  );
}

export default function ResourcesPage() {
  return <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading resources...</div>}><Inner /></Suspense>;
}
