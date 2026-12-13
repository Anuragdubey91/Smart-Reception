"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { BusinessCategory, ResourceItem, ServiceItem } from "@/types/domain";
import type { AvailabilitySlot } from "@/lib/booking/strategies";

export function PublicBookingForm({
  businessSlug,
  category,
  resources,
  services,
}: {
  businessSlug: string;
  category: BusinessCategory;
  resources: ResourceItem[];
  services: ServiceItem[];
}) {
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [serviceId, setServiceId] = useState(services[0]?.id || "");
  const [resourceId, setResourceId] = useState(resources[0]?.id || "");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [checkOutDate, setCheckOutDate] = useState(() =>
    new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)
  );
  const [partySize, setPartySize] = useState(1);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    booking_ref: string;
    status: string;
    start_at: string;
    total_amount: number;
    currency: string;
  } | null>(null);

  useEffect(() => {
    async function loadSlots() {
      setLoadingSlots(true);
      try {
        const qs = new URLSearchParams({ date, partySize: String(partySize) });
        if (resourceId) qs.set("resourceId", resourceId);
        if (serviceId) qs.set("serviceId", serviceId);
        if (category === "HOTEL" && checkOutDate > date) {
          qs.set("checkOutDate", checkOutDate);
        }
        const res = await fetch(`/api/public/business/${businessSlug}/availability?${qs.toString()}`);
        const data = await res.json();
        setSlots(data.slots ?? []);
        setSelectedIdx(0);
      } catch {
        setSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    }
    loadSlots();
  }, [businessSlug, category, date, checkOutDate, resourceId, serviceId, partySize]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const chosen = slots[selectedIdx];
    if (!chosen) {
      setError("Please select an available slot first.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/public/business/${businessSlug}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE",
          resourceId: chosen.resourceId || resourceId || null,
          startAt: chosen.startAt,
          endAt: chosen.endAt,
          checkInDate: category === "HOTEL" ? date : null,
          checkOutDate: category === "HOTEL" ? checkOutDate : null,
          partySize,
          customerName,
          customerPhone,
          customerEmail: customerEmail || null,
          specialRequests: specialRequests || null,
          items: serviceId ? [{ service_id: serviceId, quantity: 1 }] : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || data.error || "Unable to complete booking.");
        return;
      }
      setReceipt(data.booking);
    } catch {
      setError("Network error while submitting booking.");
    } finally {
      setSubmitting(false);
    }
  }

  if (receipt) {
    const confirmed = receipt.status === "CONFIRMED";
    return (
      <Card>
        <CardHeader>
          <CardTitle>
            {confirmed ? "Booking Confirmed" : "Booking Request Submitted"}
          </CardTitle>
          <CardDescription>
            Save your booking reference ID to check status, reschedule, or cancel anytime.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant={confirmed ? "success" : "warning"}>
            {confirmed
              ? "Your appointment/reservation is confirmed in our central schedule."
              : "Your request has been submitted and is pending approval from the business owner."}
          </Alert>
          <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Booking Reference</span>
              <span className="font-mono font-semibold text-sm">{receipt.booking_ref}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Status</span>
              <span className="font-semibold">{receipt.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Scheduled Time</span>
              <span>{new Date(receipt.start_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Amount</span>
              <span className="font-semibold tabular-nums">
                {formatCurrency(Number(receipt.total_amount || 0), receipt.currency)}
              </span>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => setReceipt(null)}>
            Make Another Booking
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Book Directly Online</CardTitle>
        <CardDescription>
          Real-time availability synchronized with the business&apos;s front desk.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          {error && <Alert variant="danger">{error}</Alert>}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Service</Label>
              <Select value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
                <option value="">Default Service</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({formatCurrency(Number(s.price_amount), s.currency)})
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Preferred Doctor / Room / Table / Staff</Label>
              <Select value={resourceId} onChange={(e) => setResourceId(e.target.value)}>
                <option value="">Any Available</option>
                {resources.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>{category === "HOTEL" ? "Check-In" : "Date"}</Label>
              <Input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            {category === "HOTEL" ? (
              <div className="space-y-1">
                <Label>Check-Out</Label>
                <Input type="date" min={date} value={checkOutDate} onChange={(e) => setCheckOutDate(e.target.value)} />
              </div>
            ) : (
              <div className="space-y-1">
                <Label>Guests</Label>
                <Input type="number" min={1} value={partySize} onChange={(e) => setPartySize(Number(e.target.value || 1))} />
              </div>
            )}
            <div className="space-y-1">
              <Label>Available Slots</Label>
              {loadingSlots ? (
                <p className="text-xs text-[var(--muted)] pt-2">Loading...</p>
              ) : (
                <Select
                  value={String(selectedIdx)}
                  onChange={(e) => setSelectedIdx(Number(e.target.value))}
                  disabled={slots.length === 0}
                >
                  {slots.length === 0 ? (
                    <option>No slots available</option>
                  ) : (
                    slots.map((sl, i) => (
                      <option key={`${sl.resourceId}-${sl.startAt}`} value={i}>
                        {sl.label} ({sl.resourceName})
                      </option>
                    ))
                  )}
                </Select>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Your Name *</Label>
              <Input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Full Name" />
            </div>
            <div className="space-y-1">
              <Label>Mobile Number *</Label>
              <Input required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="+91 98765 43210" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Email (optional, for confirmation)</Label>
              <Input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Special Requests</Label>
              <Textarea rows={1} value={specialRequests} onChange={(e) => setSpecialRequests(e.target.value)} />
            </div>
          </div>

          <Button type="submit" variant="accent" disabled={submitting || slots.length === 0}>
            {submitting ? "Submitting..." : "Confirm Booking"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
