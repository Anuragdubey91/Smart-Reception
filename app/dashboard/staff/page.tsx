import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { StaffManager } from "@/components/dashboard/catalog-crud";
import type { StaffMember } from "@/types/domain";

async function Inner() {
  const { configured, ctx, db } = await requireDashboardContext();
  if (!configured || !ctx?.business || !db) return null;
  const { data } = await db.from("staff").select("*").eq("business_id", ctx.business.id).order("created_at");
  return <StaffManager businessId={ctx.business.id} initialStaff={(data ?? []) as StaffMember[]} />;
}

export default function StaffPage() {
  return <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading staff...</div>}><Inner /></Suspense>;
}
