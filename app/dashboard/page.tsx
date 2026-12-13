import Link from "next/link";
import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { CalendarDays, Plus, QrCode } from "lucide-react";

async function OverviewContent() {
  const { configured, ctx, db } = await requireDashboardContext();
  if (!configured || !ctx?.business || !db) return null;

  const businessId = ctx.business.id;
  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);

  const [allBookingsRes, settingsRes] = await Promise.all([
    db
      .from("bookings")
      .select("id, booking_ref, status, source, start_at, end_at, total_amount, currency, customer_name, customer_phone, resources(name)")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(500),
    db
      .from("business_settings")
      .select("currency, emergency_closed, default_booking_mode")
      .eq("business_id", businessId)
      .single(),
  ]);

  const bookings = allBookingsRes.data ?? [];
  const currency = settingsRes.data?.currency || "INR";

  const totalBookings = bookings.length;
  const todaysBookings = bookings.filter((b) => {
    const s = new Date(b.start_at);
    return s >= todayStart && s <= todayEnd;
  }).length;
  const pendingCount = bookings.filter((b) => b.status === "PENDING").length;
  const confirmedCount = bookings.filter((b) => b.status === "CONFIRMED").length;
  const cancelledCount = bookings.filter((b) => b.status === "CANCELLED").length;
  const revenue = bookings
    .filter((b) => b.status === "CONFIRMED" || b.status === "COMPLETED")
    .reduce((sum, b) => sum + Number(b.total_amount || 0), 0);

  const upcoming = bookings
    .filter(
      (b) =>
        ["CONFIRMED", "PENDING"].includes(b.status) &&
        new Date(b.start_at) >= now
    )
    .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime())
    .slice(0, 6);

  const recent = bookings.slice(0, 6);

  // Booking source distribution
  const sourceCounts = bookings.reduce<Record<string, number>>((acc, b) => {
    acc[b.source] = (acc[b.source] || 0) + 1;
    return acc;
  }, {});

  const metrics = [
    { label: "Total Bookings", value: totalBookings },
    { label: "Today's Bookings", value: todaysBookings },
    { label: "Pending Requests", value: pendingCount },
    { label: "Confirmed", value: confirmedCount },
    { label: "Cancelled", value: cancelledCount },
    { label: "Confirmed Revenue", value: formatCurrency(revenue, currency) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--foreground)]">
            Operations Overview
          </h1>
          <p className="text-xs text-[var(--muted)]">
            Live metrics across AI receptionist, phone, walk-in, and web channels.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/dashboard/bookings?new=1">
            <Button variant="accent" size="sm">
              <Plus className="h-3.5 w-3.5" /> New Manual Booking
            </Button>
          </Link>
          <Link href="/dashboard/calendar">
            <Button variant="outline" size="sm">
              <CalendarDays className="h-3.5 w-3.5" /> Calendar
            </Button>
          </Link>
          <Link href="/dashboard/qr">
            <Button variant="outline" size="sm">
              <QrCode className="h-3.5 w-3.5" /> QR &amp; Link
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {metrics.map((m) => (
          <Card key={m.label}>
            <CardContent className="p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--muted)]">
                {m.label}
              </p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--foreground)]">
                {m.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Upcoming Appointments */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Upcoming Appointments</CardTitle>
              <CardDescription>Next scheduled slots from the unified database</CardDescription>
            </div>
            <Link href="/dashboard/bookings" className="text-xs font-medium text-[var(--accent)] hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {upcoming.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--muted)]">
                No upcoming appointments yet. Share your QR code or add a manual booking.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {upcoming.map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-[var(--foreground)]">
                          {b.booking_ref}
                        </span>
                        <span className="font-medium text-[var(--foreground)]">
                          {b.customer_name}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[var(--muted)]">
                        {new Date(b.start_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                        {(b.resources as unknown as { name?: string } | null)?.name
                          ? ` • ${(b.resources as unknown as { name?: string }).name}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{b.source}</Badge>
                      <Badge variant={b.status === "CONFIRMED" ? "success" : "warning"}>
                        {b.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Booking Source Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Booking Sources</CardTitle>
            <CardDescription>Real distribution by channel</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.keys(sourceCounts).length === 0 ? (
              <p className="text-xs text-[var(--muted)]">No booking source data recorded yet.</p>
            ) : (
              Object.entries(sourceCounts).map(([source, count]) => {
                const pct = Math.round((count / Math.max(1, totalBookings)) * 100);
                return (
                  <div key={source} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--foreground)]">{source}</span>
                      <span className="tabular-nums text-[var(--muted)]">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--surface)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--accent)] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Bookings</CardTitle>
          <CardDescription>Latest bookings created across all channels</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {recent.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--muted)]">
              No bookings recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {recent.map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs">
                  <div>
                    <span className="font-mono font-medium">{b.booking_ref}</span>
                    <span className="mx-2 text-[var(--muted)]">•</span>
                    <span className="font-medium">{b.customer_name}</span>
                    <span className="ml-2 text-[var(--muted)]">({b.customer_phone})</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="tabular-nums font-medium">
                      {formatCurrency(Number(b.total_amount || 0), b.currency || currency)}
                    </span>
                    <Badge variant="secondary">{b.source}</Badge>
                    <Badge
                      variant={
                        b.status === "CONFIRMED" || b.status === "COMPLETED"
                          ? "success"
                          : b.status === "PENDING"
                          ? "warning"
                          : "danger"
                      }
                    >
                      {b.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function DashboardOverviewPage() {
  return (
    <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading overview...</div>}>
      <OverviewContent />
    </Suspense>
  );
}
