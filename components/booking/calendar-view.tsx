"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight, Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { ManualBookingModal } from "./manual-booking-modal";
import { formatCurrency } from "@/lib/utils";
import type { BusinessCategory, ResourceItem, ServiceItem } from "@/types/domain";

interface CalendarBooking {
  id: string;
  booking_ref: string;
  status: string;
  source: string;
  start_at: string;
  end_at: string;
  resource_id: string | null;
  customer_name: string;
  customer_phone: string;
  total_amount: number;
  currency: string;
  notes: string | null;
  resources?: { name: string } | null;
}

export function CalendarView({
  businessId,
  category,
  resources,
  services,
}: {
  businessId: string;
  category: BusinessCategory;
  resources: ResourceItem[];
  services: ServiceItem[];
}) {
  const [view, setView] = useState<"day" | "week" | "month">("week");
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [bookings, setBookings] = useState<CalendarBooking[]>([]);
  const [resourceFilter, setResourceFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<CalendarBooking | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [rescheduleTime, setRescheduleTime] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    try {
      const res = await fetch(`/api/dashboard/bookings?businessId=${businessId}`);
      const data = await res.json();
      setBookings(data.bookings ?? []);
    } catch {
      setBookings([]);
    }
  }, [businessId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/dashboard/bookings?businessId=${businessId}`)
      .then((res) => res.json())
      .then((data) => {
        if (active) setBookings(data.bookings ?? []);
      })
      .catch(() => {
        if (active) setBookings([]);
      });
    return () => {
      active = false;
    };
  }, [businessId]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (resourceFilter !== "ALL" && b.resource_id !== resourceFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          b.customer_name.toLowerCase().includes(q) ||
          b.booking_ref.toLowerCase().includes(q) ||
          b.customer_phone.includes(q)
        );
      }
      return true;
    });
  }, [bookings, resourceFilter, search]);

  function navigate(dir: -1 | 1) {
    if (view === "day") setCursorDate((d) => (dir === 1 ? addDays(d, 1) : subDays(d, 1)));
    else if (view === "week") setCursorDate((d) => (dir === 1 ? addDays(d, 7) : subDays(d, 7)));
    else setCursorDate((d) => (dir === 1 ? addMonths(d, 1) : subMonths(d, 1)));
  }

  const daysToDisplay = useMemo(() => {
    if (view === "day") return [cursorDate];
    if (view === "week") {
      const start = startOfWeek(cursorDate, { weekStartsOn: 1 });
      return Array.from({ length: 7 }, (_, i) => addDays(start, i));
    }
    const start = startOfWeek(startOfMonth(cursorDate), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursorDate), { weekStartsOn: 1 });
    const list: Date[] = [];
    let curr = start;
    while (curr <= end) {
      list.push(curr);
      curr = addDays(curr, 1);
    }
    return list;
  }, [view, cursorDate]);

  async function handleStatusChange(bookingId: string, status: string) {
    setActionError(null);
    const res = await fetch(`/api/dashboard/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId, status }),
    });
    const data = await res.json();
    if (!res.ok) {
      setActionError(data.message || data.error);
      return;
    }
    setSelectedBooking(null);
    loadBookings();
  }

  async function handleReschedule(booking: CalendarBooking) {
    if (!rescheduleTime) return;
    setActionError(null);
    const oldDurationMs =
      new Date(booking.end_at).getTime() - new Date(booking.start_at).getTime();
    const newStart = new Date(rescheduleTime);
    const newEnd = new Date(newStart.getTime() + Math.max(oldDurationMs, 30 * 60_000));

    const res = await fetch(`/api/dashboard/bookings/${booking.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId,
        action: "RESCHEDULE",
        newStartAt: newStart.toISOString(),
        newEndAt: newEnd.toISOString(),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setActionError(data.message || data.error || "Could not reschedule booking.");
      return;
    }
    setSelectedBooking(null);
    loadBookings();
  }

  const statusTone = (status: string) => {
    if (status === "CONFIRMED" || status === "COMPLETED")
      return "border-emerald-200 bg-[var(--success-soft)] text-[var(--success)]";
    if (status === "PENDING")
      return "border-amber-200 bg-[var(--warning-soft)] text-[var(--warning)]";
    return "border-red-200 bg-[var(--danger-soft)] text-[var(--danger)]";
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--foreground)]">
            Booking Calendar
          </h1>
          <p className="text-xs text-[var(--muted)]">
            Live synchronized schedule across AI receptionist, phone, and walk-in bookings.
          </p>
        </div>
        <Button variant="accent" size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-3.5 w-3.5" /> New Booking
        </Button>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => navigate(-1)} aria-label="Previous">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCursorDate(new Date())}>
            Today
          </Button>
          <Button variant="outline" size="icon" onClick={() => navigate(1)} aria-label="Next">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <span className="ml-2 text-sm font-semibold">
            {format(cursorDate, view === "month" ? "MMMM yyyy" : "dd MMM yyyy")}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-44">
            <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-[var(--muted)]" />
            <Input
              className="pl-8 h-8 text-xs"
              placeholder="Search booking..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            className="w-40 h-8 text-xs"
            value={resourceFilter}
            onChange={(e) => setResourceFilter(e.target.value)}
          >
            <option value="ALL">All Resources</option>
            {resources.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>
          <Tabs
            value={view}
            onValueChange={(v) => setView(v as "day" | "week" | "month")}
            items={[
              { value: "day", label: "Day" },
              { value: "week", label: "Week" },
              { value: "month", label: "Month" },
            ]}
          />
        </div>
      </div>

      {/* Calendar Grid */}
      <Card className="overflow-hidden">
        <div
          className={`grid ${
            view === "day"
              ? "grid-cols-1"
              : "grid-cols-1 sm:grid-cols-7"
          } divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]`}
        >
          {daysToDisplay.map((day) => {
            const dayBookings = filteredBookings
              .filter((b) => isSameDay(new Date(b.start_at), day))
              .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime());

            const inMonth = view !== "month" || isSameMonth(day, cursorDate);
            const isToday = isSameDay(day, new Date());

            return (
              <div
                key={day.toISOString()}
                className={`min-h-[140px] p-2.5 ${
                  view === "month" ? "border-b border-[var(--border)]" : "min-h-[380px]"
                } ${!inMonth ? "bg-[var(--surface)]/60 opacity-60" : "bg-[var(--background)]"}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`text-xs font-medium ${
                      isToday
                        ? "rounded-md bg-[var(--accent)] px-1.5 py-0.5 text-white"
                        : "text-[var(--muted-foreground)]"
                    }`}
                  >
                    {view === "month" ? format(day, "d") : format(day, "EEE dd MMM")}
                  </span>
                  {dayBookings.length > 0 && (
                    <span className="text-[10px] tabular-nums text-[var(--muted)]">
                      {dayBookings.length}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  {dayBookings.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setSelectedBooking(b);
                        setActionError(null);
                        setRescheduleTime(format(new Date(b.start_at), "yyyy-MM-dd'T'HH:mm"));
                      }}
                      className={`w-full rounded border px-2 py-1 text-left text-[11px] transition-opacity hover:opacity-85 cursor-pointer ${statusTone(
                        b.status
                      )}`}
                    >
                      <div className="flex items-center justify-between gap-1 font-medium">
                        <span className="truncate">{b.customer_name}</span>
                        <span className="tabular-nums shrink-0">
                          {format(new Date(b.start_at), "hh:mm a")}
                        </span>
                      </div>
                      <div className="truncate text-[10px] opacity-80">
                        {b.resources?.name || b.booking_ref} • {b.source}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Booking Details Drawer */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setSelectedBooking(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-[var(--background)] border-l border-[var(--border)] h-full overflow-y-auto p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between border-b border-[var(--border)] pb-4">
              <div>
                <p className="font-mono text-xs text-[var(--accent)] font-semibold">
                  {selectedBooking.booking_ref}
                </p>
                <h3 className="text-base font-semibold mt-0.5">
                  {selectedBooking.customer_name}
                </h3>
                <p className="text-xs text-[var(--muted)]">{selectedBooking.customer_phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="rounded p-1 hover:bg-[var(--surface)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {actionError && <Alert variant="danger">{actionError}</Alert>}

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Status</span>
                <Badge>{selectedBooking.status}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Source</span>
                <Badge variant="secondary">{selectedBooking.source}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Resource</span>
                <span className="font-medium">{selectedBooking.resources?.name || "General"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Start Time</span>
                <span className="tabular-nums">
                  {new Date(selectedBooking.start_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Amount</span>
                <span className="font-medium tabular-nums">
                  {formatCurrency(Number(selectedBooking.total_amount || 0), selectedBooking.currency)}
                </span>
              </div>
            </div>

            {["PENDING", "CONFIRMED"].includes(selectedBooking.status) && (
              <div className="space-y-3 border-t border-[var(--border)] pt-4">
                <Label>Reschedule Slot</Label>
                <div className="flex gap-2">
                  <Input
                    type="datetime-local"
                    value={rescheduleTime}
                    onChange={(e) => setRescheduleTime(e.target.value)}
                  />
                  <Button size="sm" variant="outline" onClick={() => handleReschedule(selectedBooking)}>
                    Move
                  </Button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
              {selectedBooking.status === "PENDING" && (
                <>
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={() => handleStatusChange(selectedBooking.id, "CONFIRMED")}
                  >
                    Approve Booking
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleStatusChange(selectedBooking.id, "REJECTED")}
                  >
                    Reject
                  </Button>
                </>
              )}
              {selectedBooking.status === "CONFIRMED" && (
                <>
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={() => handleStatusChange(selectedBooking.id, "COMPLETED")}
                  >
                    Mark Completed
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleStatusChange(selectedBooking.id, "NO_SHOW")}
                  >
                    Mark No-Show
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleStatusChange(selectedBooking.id, "CANCELLED")}
                  >
                    Cancel Booking
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <ManualBookingModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        businessId={businessId}
        category={category}
        resources={resources}
        services={services}
        initialDate={format(cursorDate, "yyyy-MM-dd")}
        onCreated={loadBookings}
      />
    </div>
  );
}
