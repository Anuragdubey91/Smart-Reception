import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

async function Inner() {
  const { configured, ctx, db } = await requireDashboardContext();
  if (!configured || !ctx?.business || !db) return null;

  const { data: bookings } = await db
    .from("bookings")
    .select("status, source, total_amount, currency, created_at")
    .eq("business_id", ctx.business.id);

  const list = bookings ?? [];
  const total = list.length;
  const completedOrConfirmed = list.filter((b) =>
    ["CONFIRMED", "COMPLETED"].includes(b.status)
  );
  const totalRevenue = completedOrConfirmed.reduce(
    (sum, b) => sum + Number(b.total_amount || 0),
    0
  );

  const byStatus = list.reduce<Record<string, number>>((acc, b) => {
    acc[b.status] = (acc[b.status] || 0) + 1;
    return acc;
  }, {});

  const bySource = list.reduce<Record<string, { count: number; rev: number }>>((acc, b) => {
    const cur = acc[b.source] || { count: 0, rev: 0 };
    cur.count += 1;
    if (["CONFIRMED", "COMPLETED"].includes(b.status)) {
      cur.rev += Number(b.total_amount || 0);
    }
    acc[b.source] = cur;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Reports &amp; Analytics</h1>
        <p className="text-xs text-[var(--muted)]">
          Verified operational metrics calculated directly from database bookings.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[var(--muted)]">Total Recorded Bookings</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[var(--muted)]">Confirmed &amp; Completed</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{completedOrConfirmed.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[var(--muted)]">Confirmed Booking Value</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {formatCurrency(totalRevenue, list[0]?.currency || "INR")}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Status Breakdown</CardTitle>
            <CardDescription>Lifecycle counts across all bookings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.keys(byStatus).length === 0 ? (
              <p className="text-xs text-[var(--muted)]">No bookings yet.</p>
            ) : (
              Object.entries(byStatus).map(([st, count]) => (
                <div key={st} className="flex justify-between text-xs border-b border-[var(--border)] pb-2">
                  <span className="font-medium">{st}</span>
                  <span className="tabular-nums">{count}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Channel Performance</CardTitle>
            <CardDescription>Volume and revenue by booking source</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.keys(bySource).length === 0 ? (
              <p className="text-xs text-[var(--muted)]">No channel data yet.</p>
            ) : (
              Object.entries(bySource).map(([src, stats]) => (
                <div key={src} className="flex justify-between text-xs border-b border-[var(--border)] pb-2">
                  <span className="font-medium">{src}</span>
                  <span className="tabular-nums">
                    {stats.count} bookings • {formatCurrency(stats.rev)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function ReportsPage() {
  return <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading reports...</div>}><Inner /></Suspense>;
}
