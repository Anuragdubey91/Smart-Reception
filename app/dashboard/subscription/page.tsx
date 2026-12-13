import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { SubscriptionManager } from "@/components/dashboard/subscription-manager";

async function Inner() {
  const { configured, ctx, db } = await requireDashboardContext();
  if (!configured || !ctx?.business || !db) return null;
  const { data } = await db
    .from("subscriptions")
    .select("*")
    .eq("business_id", ctx.business.id)
    .single();
  return <SubscriptionManager businessId={ctx.business.id} subscription={data} />;
}

export default function SubscriptionPage() {
  return <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading subscription...</div>}><Inner /></Suspense>;
}
