"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { formatCurrency } from "@/lib/utils";
import type { BusinessCategory, ResourceItem, ServiceItem } from "@/types/domain";
import type { AvailabilitySlot } from "@/lib/booking/strategies";

interface ManualBookingModalProps {
  open: boolean;
  onClose: () => void;
  businessId: string;
  category: BusinessCategory;
  resources: ResourceItem[];
  services: ServiceItem[];
  initialDate?: string;
  onCreated: () => void;
}

export function ManualBookingModal({
  open,
  onClose,
  businessId,
  category,
  resources,
  services,
  initialDate,
  onCreated,
}: ManualBookingModalProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [source, setSource] = useState<"PHONE" | "WALK_IN" | "MANUAL">("PHONE");
  const [resourceId, setResourceId] = useState<string>(resources[0]?.id || "");
  const [serviceId, setServiceId] = useState<string>(services[0]?.id || "");
  const [date, setDate] = useState<string>(initialDate || today);
  const [checkOutDate, setCheckOutDate] = useState<string>(today);
  const [partySize, setPartySize] = useState<number>(1);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(0);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    async function fetchSlots() {
      setLoadingSlots(true);
      try {
        const qs = new URLSearchParams({
          businessId,
          date,
          partySize: String(partySize),
        });
        if (resourceId) qs.set("resourceId", resourceId);
        if (serviceId) qs.set("serviceId", serviceId);
        if (category === "HOTEL" && checkOutDate > date) {
          qs.set("checkOutDate", checkOutDate);
        }
        const res = await fetch(`/api/dashboard/availability?${qs.toString()}`);
        const data = await res.json();
        setSlots(data.slots ?? []);
        setSelectedSlotIdx(0);
      } catch {
        setSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    }
    fetchSlots();
  }, [open, businessId, date, checkOutDate, resourceId, serviceId, partySize, category]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const chosenSlot = slots[selectedSlotIdx];
    if (!chosenSlot) {
      setError("Please select an available slot before creating the booking.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId,
          resourceId: chosenSlot.resourceId || resourceId || null,
          source,
          startAt: chosenSlot.startAt,
          endAt: chosenSlot.endAt,
          checkInDate: category === "HOTEL" ? date : null,
          checkOutDate: category === "HOTEL" ? checkOutDate : null,
          partySize,
          customerName,
          customerPhone,
          customerEmail: customerEmail || null,
          notes: notes || null,
          forceStatus: "CONFIRMED",
          items: serviceId ? [{ service_id: serviceId, quantity: 1 }] : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || data.error || "Could not create booking.");
        return;
      }
      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
      setNotes("");
      onCreated();
      onClose();
    } catch {
      setError("Network error while creating manual booking.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New Manual / Phone / Walk-In Booking"
      description="Writes directly to the central database and immediately updates AI availability."
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="danger">{error}</Alert>}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label>Booking Source</Label>
            <Select value={source} onChange={(e) => setSource(e.target.value as "PHONE" | "WALK_IN" | "MANUAL")}>
              <option value="PHONE">Phone Call</option>
              <option value="WALK_IN">Walk-In Customer</option>
              <option value="MANUAL">Manual Desk Entry</option>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Service</Label>
            <Select value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
              <option value="">Default / Resource Rate</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({formatCurrency(Number(s.price_amount), s.currency)})
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <Label>Resource / Staff</Label>
            <Select value={resourceId} onChange={(e) => setResourceId(e.target.value)}>
              <option value="">Any Available</option>
              {resources.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label>{category === "HOTEL" ? "Check-In Date" : "Date"}</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          {category === "HOTEL" ? (
            <div className="space-y-1">
              <Label>Check-Out Date</Label>
              <Input type="date" value={checkOutDate} onChange={(e) => setCheckOutDate(e.target.value)} />
            </div>
          ) : (
            <div className="space-y-1">
              <Label>Guests / Party Size</Label>
              <Input
                type="number"
                min={1}
                value={partySize}
                onChange={(e) => setPartySize(Number(e.target.value || 1))}
              />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <Label>Available Real-Time Slots</Label>
          {loadingSlots ? (
            <p className="text-xs text-[var(--muted)]">Checking central availability...</p>
          ) : slots.length === 0 ? (
            <Alert variant="warning">
              No open slots found for the selected criteria. Adjust date, resource, or working hours.
            </Alert>
          ) : (
            <Select
              value={String(selectedSlotIdx)}
              onChange={(e) => setSelectedSlotIdx(Number(e.target.value))}
            >
              {slots.map((sl, i) => (
                <option key={`${sl.resourceId}-${sl.startAt}`} value={i}>
                  {sl.label} — {sl.resourceName} ({formatCurrency(sl.priceAmount, sl.currency)})
                </option>
              ))}
            </Select>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label>Customer Name *</Label>
            <Input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Vikram Singh"
            />
          </div>
          <div className="space-y-1">
            <Label>Mobile Number *</Label>
            <Input
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+91 98765 00001"
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label>Email (optional)</Label>
          <Input
            type="email"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="vikram@example.com"
          />
        </div>

        <div className="space-y-1">
          <Label>Reception Notes</Label>
          <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="accent" disabled={submitting || slots.length === 0}>
            {submitting ? "Creating..." : "Confirm Manual Booking"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
