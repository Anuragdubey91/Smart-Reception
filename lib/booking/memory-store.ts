import { rangesOverlap } from "./strategies";
import type {
  BookingHoldRecord,
  BookingMode,
  BookingRecord,
  BookingSource,
  BookingStatus,
  ResourceItem,
  ServiceItem,
} from "@/types/domain";
import { generateBookingRef } from "@/lib/utils";

/**
 * Deterministic transactional in-memory store mirroring PostgreSQL's
 * advisory-lock booking RPC semantics for automated unit and concurrency testing.
 */
export class InMemoryBookingEngine {
  private locks = new Map<string, Promise<void>>();
  public resources: ResourceItem[] = [];
  public services: ServiceItem[] = [];
  public bookings: BookingRecord[] = [];
  public holds: BookingHoldRecord[] = [];
  public defaultMode: BookingMode = "AUTO_CONFIRM";
  public emergencyClosed = false;

  private async withAdvisoryLock<T>(key: string, fn: () => Promise<T> | T): Promise<T> {
    const prev = this.locks.get(key) ?? Promise.resolve();
    let release!: () => void;
    const next = new Promise<void>((res) => {
      release = res;
    });
    this.locks.set(key, prev.then(() => next));
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  }

  public expireStaleHolds(now = new Date()): number {
    let expired = 0;
    for (const h of this.holds) {
      if (!h.released_at && !h.booking_id && new Date(h.expires_at).getTime() <= now.getTime()) {
        h.released_at = now.toISOString();
        expired += 1;
      }
    }
    return expired;
  }

  public async createHold(params: {
    businessId: string;
    resourceId: string;
    startAt: string;
    endAt: string;
    partySize?: number;
    customerPhone?: string;
    ttlMs?: number;
    now?: Date;
  }): Promise<{ ok: boolean; error?: string; hold?: BookingHoldRecord }> {
    const lockKey = `${params.businessId}:${params.resourceId}`;
    return this.withAdvisoryLock(lockKey, () => {
      const now = params.now ?? new Date();
      this.expireStaleHolds(now);

      if (this.emergencyClosed) {
        return { ok: false, error: "BUSINESS_EMERGENCY_CLOSED" };
      }

      const res = this.resources.find(
        (r) => r.id === params.resourceId && r.business_id === params.businessId && r.is_active
      );
      if (!res) return { ok: false, error: "RESOURCE_NOT_FOUND" };

      const partySize = params.partySize ?? 1;
      if (res.resource_type === "TABLE" && partySize > res.capacity) {
        return { ok: false, error: "CAPACITY_EXCEEDED" };
      }

      const startMs = new Date(params.startAt).getTime();
      const endMs = new Date(params.endAt).getTime();
      if (endMs <= startMs) return { ok: false, error: "INVALID_TIME_RANGE" };

      const activeBookings = this.bookings.filter(
        (b) =>
          b.business_id === params.businessId &&
          b.resource_id === params.resourceId &&
          ["CONFIRMED", "PENDING", "HOLD"].includes(b.status) &&
          rangesOverlap(startMs, endMs, new Date(b.start_at).getTime(), new Date(b.end_at).getTime())
      );

      const activeHolds = this.holds.filter(
        (h) =>
          h.business_id === params.businessId &&
          h.resource_id === params.resourceId &&
          !h.released_at &&
          !h.booking_id &&
          new Date(h.expires_at).getTime() > now.getTime() &&
          rangesOverlap(startMs, endMs, new Date(h.start_at).getTime(), new Date(h.end_at).getTime())
      );

      if (activeBookings.length + activeHolds.length >= Math.max(1, res.quantity)) {
        return { ok: false, error: "SLOT_UNAVAILABLE" };
      }

      const hold: BookingHoldRecord = {
        id: crypto.randomUUID(),
        business_id: params.businessId,
        resource_id: params.resourceId,
        hold_token: crypto.randomUUID(),
        customer_phone: params.customerPhone ?? null,
        start_at: params.startAt,
        end_at: params.endAt,
        party_size: partySize,
        expires_at: new Date(now.getTime() + (params.ttlMs ?? 600_000)).toISOString(),
        released_at: null,
        booking_id: null,
        created_at: now.toISOString(),
      };
      this.holds.push(hold);
      return { ok: true, hold };
    });
  }

  public async createBooking(params: {
    businessId: string;
    resourceId: string;
    source: BookingSource;
    startAt: string;
    endAt: string;
    partySize?: number;
    customerName: string;
    customerPhone: string;
    serviceIds?: string[];
    holdToken?: string | null;
    now?: Date;
  }): Promise<{ ok: boolean; error?: string; booking?: BookingRecord }> {
    const lockKey = `${params.businessId}:${params.resourceId}`;
    return this.withAdvisoryLock(lockKey, async () => {
      // Tiny async yield to verify mutual exclusion under concurrent Promise.all calls
      await Promise.resolve();

      const now = params.now ?? new Date();
      this.expireStaleHolds(now);

      if (this.emergencyClosed) {
        return { ok: false, error: "BUSINESS_EMERGENCY_CLOSED" };
      }

      if (params.holdToken) {
        const hold = this.holds.find(
          (h) =>
            h.hold_token === params.holdToken &&
            h.business_id === params.businessId &&
            !h.released_at &&
            !h.booking_id &&
            new Date(h.expires_at).getTime() > now.getTime()
        );
        if (!hold) return { ok: false, error: "HOLD_EXPIRED_OR_INVALID" };
      }

      const res = this.resources.find(
        (r) => r.id === params.resourceId && r.business_id === params.businessId && r.is_active
      );
      if (!res) return { ok: false, error: "RESOURCE_NOT_FOUND" };

      const partySize = params.partySize ?? 1;
      if (res.resource_type === "TABLE" && partySize > res.capacity) {
        return { ok: false, error: "CAPACITY_EXCEEDED" };
      }

      const startMs = new Date(params.startAt).getTime();
      const endMs = new Date(params.endAt).getTime();
      if (endMs <= startMs) return { ok: false, error: "INVALID_TIME_RANGE" };

      const activeBookings = this.bookings.filter(
        (b) =>
          b.business_id === params.businessId &&
          b.resource_id === params.resourceId &&
          ["CONFIRMED", "PENDING", "HOLD"].includes(b.status) &&
          rangesOverlap(startMs, endMs, new Date(b.start_at).getTime(), new Date(b.end_at).getTime())
      );

      const otherHolds = this.holds.filter(
        (h) =>
          h.business_id === params.businessId &&
          h.resource_id === params.resourceId &&
          h.hold_token !== params.holdToken &&
          !h.released_at &&
          !h.booking_id &&
          new Date(h.expires_at).getTime() > now.getTime() &&
          rangesOverlap(startMs, endMs, new Date(h.start_at).getTime(), new Date(h.end_at).getTime())
      );

      if (activeBookings.length + otherHolds.length >= Math.max(1, res.quantity)) {
        return { ok: false, error: "SLOT_CONFLICT" };
      }

      let effectiveMode: BookingMode = this.defaultMode;
      if (effectiveMode === "HYBRID" && res.booking_mode_override) {
        effectiveMode = res.booking_mode_override;
      }

      let totalAmount = res.base_price_override ?? 0;
      if (params.serviceIds?.length) {
        const svcs = this.services.filter(
          (s) => s.business_id === params.businessId && params.serviceIds!.includes(s.id)
        );
        totalAmount = svcs.reduce((sum, s) => sum + s.price_amount, 0);
        const overrideSvc = svcs.find((s) => s.booking_mode_override);
        if (effectiveMode === "HYBRID" && overrideSvc?.booking_mode_override) {
          effectiveMode = overrideSvc.booking_mode_override;
        }
      }

      const finalStatus: BookingStatus =
        effectiveMode === "OWNER_APPROVAL" ? "PENDING" : "CONFIRMED";

      const booking: BookingRecord = {
        id: crypto.randomUUID(),
        business_id: params.businessId,
        booking_ref: generateBookingRef(),
        customer_id: null,
        resource_id: params.resourceId,
        staff_id: res.staff_id,
        source: params.source,
        status: finalStatus,
        approval_required: finalStatus === "PENDING",
        start_at: params.startAt,
        end_at: params.endAt,
        check_in_date: null,
        check_out_date: null,
        party_size: partySize,
        total_amount: totalAmount,
        currency: "INR",
        customer_name: params.customerName,
        customer_phone: params.customerPhone,
        customer_email: null,
        notes: null,
        special_requests: null,
        cancellation_reason: null,
        confirmed_at: finalStatus === "CONFIRMED" ? now.toISOString() : null,
        cancelled_at: null,
        completed_at: null,
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
      };

      this.bookings.push(booking);

      if (params.holdToken) {
        const hold = this.holds.find((h) => h.hold_token === params.holdToken);
        if (hold) {
          hold.booking_id = booking.id;
          hold.released_at = now.toISOString();
        }
      }

      return { ok: true, booking };
    });
  }
}
