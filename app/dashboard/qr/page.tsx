import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { QrPublicLinkPanel } from "@/components/dashboard/qr-panel";

async function Inner() {
  const { configured, ctx } = await requireDashboardContext();
  if (!configured || !ctx?.business) return null;
  return (
    <QrPublicLinkPanel
      businessId={ctx.business.id}
      slug={ctx.business.slug}
      status={ctx.business.status}
    />
  );
}

export default function QrPage() {
  return <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading QR tools...</div>}><Inner /></Suspense>;
}
