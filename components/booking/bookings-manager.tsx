"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert } from "@/components/ui/alert";
import { formatCurrency } from "@/lib/utils";
import { ManualBookingModal } from "./manual-booking-modal";
import type { BusinessCategory, ResourceItem, ServiceItem } from "@/types/domain";

interface BookingRow {
  id: string;
  booking_ref: string;
  status: string;
  source: string;
  start_at: string;
  end_at: string;
  party_size: number;
  total_amount: number;
  currency: string;
  customer_name: string;
  customer_phone: string;
  resources?: { name: string } | null;
}

export function BookingsManager({
  businessId,
  category,
  resources,
  services,
  openNewInitially = false,
}: {
  businessId: string;
  category: BusinessCategory;
  resources: ResourceItem[];
  services: ServiceItem[];
  openNewInitially?: boolean;
}) {
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(openNewInitially);

  const pageSize = 12;

  const buildQueryString = useCallback(() => {
    const qs = new URLSearchParams({ businessId });
    if (statusFilter !== "ALL") qs.set("status", statusFilter);
    if (sourceFilter !== "ALL") qs.set("source", sourceFilter);
    if (search.trim()) qs.set("q", search.trim());
    return qs.toString();
  }, [businessId, statusFilter, sourceFilter, search]);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/dashboard/bookings?${buildQueryString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load bookings.");
      } else {
        setBookings(data.bookings ?? []);
      }
    } catch {
      setError("Network error loading bookings.");
    } finally {
      setLoading(false);
    }
  }, [buildQueryString]);

  useEffect(() => {
    let active = true;
    fetch(`/api/dashboard/bookings?${buildQueryString()}`)
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (!active) return;
        setLoading(false);
        if (!ok) {
          setError(data.error || "Failed to load bookings.");
        } else {
          setError(null);
          setBookings(data.bookings ?? []);
        }
      })
      .catch(() => {
        if (active) {
          setLoading(false);
          setError("Network error loading bookings.");
        }
      });
    return () => {
      active = false;
    };
  }, [buildQueryString]);

  const sorted = useMemo(() => {
    const copy = [...bookings];
    copy.sort((a, b) => {
      const diff = new Date(a.start_at).getTime() - new Date(b.start_at).getTime();
      return sortOrder === "asc" ? diff : -diff;
    });
    return copy;
  }, [bookings, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

  async function updateStatus(bookingId: string, status: string) {
    try {
      const res = await fetch(`/api/dashboard/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId, status }),
      });
      if (res.ok) fetchBookings();
    } catch {
      setError("Failed to update booking status.");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--foreground)]">
            Unified Booking Management
          </h1>
          <p className="text-xs text-[var(--muted)]">
            Manage AI, phone, walk-in, website, WhatsApp, and external reservations in one place.
          </p>
        </div>
        <Button variant="accent" size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-3.5 w-3.5" /> Add Phone / Walk-In Booking
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-[var(--muted)]" />
            <Input
              className="pl-8"
              placeholder="Search ref, customer name, or phone..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Select
            className="w-40"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending Approval</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="REJECTED">Rejected</option>
            <option value="NO_SHOW">No-Show</option>
          </Select>
          <Select
            className="w-36"
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All Sources</option>
            <option value="AI">AI Receptionist</option>
            <option value="PHONE">Phone</option>
            <option value="WALK_IN">Walk-In</option>
            <option value="WEBSITE">Website</option>
            <option value="MANUAL">Manual</option>
            <option value="WHATSAPP">WhatsApp</option>
            <option value="EXTERNAL">External</option>
          </Select>
          <Select
            className="w-36"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as "asc" | "desc")}
          >
            <option value="desc">Newest First</option>
            <option value="asc">Oldest First</option>
          </Select>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ref</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Resource &amp; Time</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-xs text-[var(--muted)]">
                  Loading bookings...
                </TableCell>
              </TableRow>
            ) : paged.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-xs text-[var(--muted)]">
                  No bookings match the current filters.
                </TableCell>
              </TableRow>
            ) : (
              paged.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-mono text-xs font-semibold">{b.booking_ref}</TableCell>
                  <TableCell>
                    <p className="text-xs font-medium">{b.customer_name}</p>
                    <p className="text-[11px] text-[var(--muted)]">{b.customer_phone}</p>
                  </TableCell>
                  <TableCell>
                    <p className="text-xs font-medium">{b.resources?.name || "General"}</p>
                    <p className="text-[11px] text-[var(--muted)] tabular-nums">
                      {new Date(b.start_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{b.source}</Badge>
                  </TableCell>
                  <TableCell className="text-xs tabular-nums font-medium">
                    {formatCurrency(Number(b.total_amount || 0), b.currency)}
                  </TableCell>
                  <TableCell>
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
                  </TableCell>
                  <TableCell className="text-right space-x-1">
                    {b.status === "PENDING" && (
                      <>
                        <Button size="sm" variant="accent" onClick={() => updateStatus(b.id, "CONFIRMED")}>
                          Approve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => updateStatus(b.id, "REJECTED")}>
                          Reject
                        </Button>
                      </>
                    )}
                    {b.status === "CONFIRMED" && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => updateStatus(b.id, "COMPLETED")}>
                          Complete
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => updateStatus(b.id, "CANCELLED")}>
                          Cancel
                        </Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[var(--border)] px-4 py-3 text-xs">
            <span className="text-[var(--muted)]">
              Page {page} of {totalPages} ({sorted.length} records)
            </span>
            <div className="space-x-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      <ManualBookingModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        businessId={businessId}
        category={category}
        resources={resources}
        services={services}
        onCreated={fetchBookings}
      />
    </div>
  );
}
