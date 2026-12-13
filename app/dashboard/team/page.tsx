import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { TeamManager } from "@/components/dashboard/business-forms";

async function Inner() {
  const { configured, ctx, db } = await requireDashboardContext();
  if (!configured || !ctx?.business || !db) return null;
  const { data } = await db
    .from("business_members")
    .select("*, profiles(full_name, email)")
    .eq("business_id", ctx.business.id)
    .order("created_at");
  return <TeamManager businessId={ctx.business.id} initialMembers={data ?? []} />;
}

export default function TeamPage() {
  return <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading team...</div>}><Inner /></Suspense>;
}
