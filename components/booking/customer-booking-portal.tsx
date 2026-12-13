"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

interface LookedUpBooking {
  id: string;
  booking_ref: string;
  status: string;
  start_at: string;
  end_at: string;
  party_size: number;
  total_amount: number;
  currency: string;
  customer_name: string;
  resource_name: string | null;
}

export function CustomerBookingPortal({ businessSlug }: { businessSlug: string }) {
  const [bookingRef, setBookingRef] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [booking, setBooking] = useState<LookedUpBooking | null>(null);
  const [newStartLocal, setNewStartLocal] = useState("");

  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/public/business/${businessSlug}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "LOOKUP", bookingRef, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBooking(null);
        setError(data.error || "Booking not found.");
      } else {
        setBooking(data.booking);
      }
    } catch {
      setError("Network error looking up booking.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel() {
    if (!booking) return;
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/public/business/${businessSlug}/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CANCEL",
        bookingRef: booking.booking_ref,
        phone,
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Could not cancel booking.");
      return;
    }
    setBooking({ ...booking, status: "CANCELLED" });
    setNotice("Your booking has been cancelled.");
  }

  async function handleReschedule() {
    if (!booking || !newStartLocal) return;
    setLoading(true);
    setError(null);
    const oldDuration =
      new Date(booking.end_at).getTime() - new Date(booking.start_at).getTime();
    const newStart = new Date(newStartLocal);
    const newEnd = new Date(newStart.getTime() + Math.max(oldDuration, 30 * 60_000));

    const res = await fetch(`/api/public/business/${businessSlug}/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "RESCHEDULE",
        bookingRef: booking.booking_ref,
        phone,
        newStartAt: newStart.toISOString(),
        newEndAt: newEnd.toISOString(),
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Selected new time is unavailable.");
      return;
    }
    setBooking({
      ...booking,
      start_at: data.booking.start_at,
      end_at: data.booking.end_at,
    });
    setNotice("Your booking has been rescheduled.");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Check, Reschedule, or Cancel Booking</CardTitle>
        <CardDescription>
          Verify your identity with your booking reference ID and mobile number.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <form onSubmit={lookup} className="grid gap-3 sm:grid-cols-3 items-end">
          <div className="space-y-1">
            <Label>Booking Reference *</Label>
            <Input
              required
              value={bookingRef}
              onChange={(e) => setBookingRef(e.target.value.toUpperCase())}
              placeholder="SR-AB12CD"
              className="font-mono"
            />
          </div>
          <div className="space-y-1">
            <Label>Mobile Number (or last 4 digits) *</Label>
            <Input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
            />
          </div>
          <Button type="submit" variant="accent" disabled={loading}>
            {loading ? "Verifying..." : "Find Booking"}
          </Button>
        </form>

        {error && <Alert variant="danger">{error}</Alert>}
        {notice && <Alert variant="success">{notice}</Alert>}

        {booking && (
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)]/50 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-sm font-semibold">{booking.booking_ref}</p>
                <p className="text-xs text-[var(--muted)]">{booking.customer_name}</p>
              </div>
              <Badge
                variant={
                  booking.status === "CONFIRMED"
                    ? "success"
                    : booking.status === "PENDING"
                    ? "warning"
                    : "danger"
                }
              >
                {booking.status}
              </Badge>
            </div>

            <div className="grid gap-2 text-xs sm:grid-cols-2">
              <div>
                <span className="text-[var(--muted)]">Scheduled:</span>{" "}
                <span className="font-medium">
                  {new Date(booking.start_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                </span>
              </div>
              <div>
                <span className="text-[var(--muted)]">Resource:</span>{" "}
                <span className="font-medium">{booking.resource_name || "Assigned"}</span>
              </div>
              <div>
                <span className="text-[var(--muted)]">Total:</span>{" "}
                <span className="font-medium tabular-nums">
                  {formatCurrency(Number(booking.total_amount || 0), booking.currency)}
                </span>
              </div>
            </div>

            {["PENDING", "CONFIRMED"].includes(booking.status) && (
              <div className="border-t border-[var(--border)] pt-4 space-y-3">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="space-y-1 flex-1 min-w-[200px]">
                    <Label>Request New Date &amp; Time</Label>
                    <Input
                      type="datetime-local"
                      value={newStartLocal}
                      onChange={(e) => setNewStartLocal(e.target.value)}
                    />
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={handleReschedule} disabled={loading || !newStartLocal}>
                    Reschedule
                  </Button>
                  <Button type="button" variant="destructive" size="sm" onClick={handleCancel} disabled={loading}>
                    Cancel Booking
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
