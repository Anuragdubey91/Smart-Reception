import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { BusinessSettingsForm } from "@/components/dashboard/business-forms";
import type { BusinessSettings } from "@/types/domain";

async function Inner() {
  const { configured, ctx, db } = await requireDashboardContext();
  if (!configured || !ctx?.business || !db) return null;
  const { data } = await db
    .from("business_settings")
    .select("*")
    .eq("business_id", ctx.business.id)
    .single();
  if (!data) return null;
  return <BusinessSettingsForm businessId={ctx.business.id} settings={data as BusinessSettings} />;
}

export default function SettingsPage() {
  return <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading settings...</div>}><Inner /></Suspense>;
}
