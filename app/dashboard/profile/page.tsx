import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { BusinessProfileForm } from "@/components/dashboard/business-forms";
import type { BusinessHours } from "@/types/domain";

async function Inner() {
  const { configured, ctx, db } = await requireDashboardContext();
  if (!configured || !ctx?.business || !db) return null;
  const { data } = await db
    .from("business_hours")
    .select("*")
    .eq("business_id", ctx.business.id)
    .order("day_of_week");
  return <BusinessProfileForm business={ctx.business} hours={(data ?? []) as BusinessHours[]} />;
}

export default function ProfilePage() {
  return <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading profile...</div>}><Inner /></Suspense>;
}
