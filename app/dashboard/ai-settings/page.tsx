import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { AISettingsForm } from "@/components/dashboard/business-forms";
import type { BusinessFAQ, BusinessSettings } from "@/types/domain";

async function Inner() {
  const { configured, ctx, db } = await requireDashboardContext();
  if (!configured || !ctx?.business || !db) return null;
  const [settingsRes, faqsRes] = await Promise.all([
    db.from("business_settings").select("*").eq("business_id", ctx.business.id).single(),
    db.from("business_faqs").select("*").eq("business_id", ctx.business.id).order("sort_order"),
  ]);
  if (!settingsRes.data) return null;
  return (
    <AISettingsForm
      businessId={ctx.business.id}
      settings={settingsRes.data as BusinessSettings}
      initialFaqs={(faqsRes.data ?? []) as BusinessFAQ[]}
    />
  );
}

export default function AISettingsPage() {
  return <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading AI settings...</div>}><Inner /></Suspense>;
}
