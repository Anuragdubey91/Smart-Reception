import { describe, expect, it } from "vitest";
import { InMemoryBookingEngine } from "@/lib/booking/memory-store";
import { calculateAvailableSlots } from "@/lib/booking/strategies";
import type { BusinessHours, ResourceItem, ServiceItem } from "@/types/domain";

const BIZ_ID = "11111111-1111-1111-1111-111111111111";

function makeHours(): BusinessHours[] {
  return [0, 1, 2, 3, 4, 5, 6].map((d) => ({
    id: `h-${d}`,
    business_id: BIZ_ID,
    day_of_week: d,
    is_closed: false,
    open_time: "09:00",
    close_time: "18:00",
    break_start: null,
    break_end: null,
  }));
}

describe("Unified Booking Engine & Concurrency Protection", () => {
  it("CRITICAL CONCURRENCY: allows only ONE booking when two simultaneous requests race for the same exclusive doctor slot", async () => {
    const engine = new InMemoryBookingEngine();
    const docId = "doc-sharma";
    engine.resources = [
      {
        id: docId,
        business_id: BIZ_ID,
        staff_id: "staff-1",
        name: "Dr. Sharma",
        resource_type: "DOCTOR",
        capacity: 1,
        quantity: 1,
        base_price_override: 500,
        booking_mode_override: null,
        is_active: true,
        metadata: {},
      },
    ];

    const startAt = "2026-12-10T04:30:00.000Z"; // 10:00 AM IST
    const endAt = "2026-12-10T05:00:00.000Z";

    const [aiAttempt, phoneAttempt] = await Promise.all([
      engine.createBooking({
        businessId: BIZ_ID,
        resourceId: docId,
        source: "AI",
        startAt,
        endAt,
        customerName: "Aarav Mehta",
        customerPhone: "9876543210",
      }),
      engine.createBooking({
        businessId: BIZ_ID,
        resourceId: docId,
        source: "PHONE",
        startAt,
        endAt,
        customerName: "Priya Nair",
        customerPhone: "9876543211",
      }),
    ]);

    const successes = [aiAttempt, phoneAttempt].filter((r) => r.ok);
    const failures = [aiAttempt, phoneAttempt].filter((r) => !r.ok);

    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);
    expect(failures[0].error).toBe("SLOT_CONFLICT");
    expect(engine.bookings).toHaveLength(1);
  });

  it("prevents overlapping hotel room bookings on same room while allowing another room on same dates", () => {
    const resources: ResourceItem[] = [
      {
        id: "room-101",
        business_id: BIZ_ID,
        staff_id: null,
        name: "Deluxe Room 101",
        resource_type: "ROOM",
        capacity: 2,
        quantity: 1,
        base_price_override: 3000,
        booking_mode_override: null,
        is_active: true,
        metadata: {},
      },
      {
        id: "room-102",
        business_id: BIZ_ID,
        staff_id: null,
        name: "Deluxe Room 102",
        resource_type: "ROOM",
        capacity: 2,
        quantity: 1,
        base_price_override: 3000,
        booking_mode_override: null,
        is_active: true,
        metadata: {},
      },
    ];

    const slots = calculateAvailableSlots({
      category: "HOTEL",
      date: "2026-12-15",
      checkOutDate: "2026-12-17",
      partySize: 2,
      businessHours: makeHours(),
      resources,
      services: [],
      rules: [],
      exceptions: [
        {
          id: "ex-1",
          business_id: BIZ_ID,
          resource_id: null,
          exception_date: "2026-12-16",
          start_time: null,
          end_time: null,
          is_closed: false,
          price_multiplier: 1.5,
          custom_price: null,
          reason: "Peak Winter",
        },
      ],
      existingBookings: [
        {
          id: "b-1",
          resource_id: "room-101",
          start_at: "2026-12-14T08:30:00.000Z",
          end_at: "2026-12-16T05:30:00.000Z",
          status: "CONFIRMED",
          party_size: 2,
        },
      ],
      activeHolds: [],
    });

    // Room 101 is occupied for Dec 14-16 overlapping Dec 15-17; Room 102 must be available
    expect(slots).toHaveLength(1);
    expect(slots[0].resourceId).toBe("room-102");
    // Night 1 = 3000, Night 2 = 3000 * 1.5 = 4500 => 7500 total
    expect(slots[0].priceAmount).toBe(7500);
  });

  it("prevents salon staff overlap across multi-service durations", () => {
    const resources: ResourceItem[] = [
      {
        id: "stylist-riya",
        business_id: BIZ_ID,
        staff_id: "s-riya",
        name: "Riya (Stylist)",
        resource_type: "STAFF_STATION",
        capacity: 1,
        quantity: 1,
        base_price_override: null,
        booking_mode_override: null,
        is_active: true,
        metadata: {},
      },
    ];
    const services: ServiceItem[] = [
      {
        id: "svc-combo",
        business_id: BIZ_ID,
        name: "Haircut + Spa",
        description: null,
        category_label: null,
        duration_minutes: 90,
        price_amount: 1800,
        currency: "INR",
        booking_mode_override: null,
        is_active: true,
        sort_order: 0,
        metadata: {},
      },
    ];

    // Existing booking 10:00 AM - 11:00 AM IST
    const slots = calculateAvailableSlots({
      category: "SALON",
      date: "2026-12-12",
      durationMinutes: 90,
      businessHours: makeHours(),
      resources,
      services,
      rules: [],
      exceptions: [],
      existingBookings: [
        {
          id: "b-salon",
          resource_id: "stylist-riya",
          start_at: "2026-12-12T10:00:00+05:30",
          end_at: "2026-12-12T11:00:00+05:30",
          status: "CONFIRMED",
          party_size: 1,
        },
      ],
      activeHolds: [],
    });

    // 9:00 AM (ends 10:30 AM) overlaps 10-11, so 09:00 AM - 10:30 AM must NOT be offered!
    const labels = slots.map((s) => s.label);
    expect(labels).not.toContain("9:00 AM - 10:30 AM");
    expect(labels).not.toContain("10:00 AM - 11:30 AM");
    expect(labels).toContain("11:00 AM - 12:30 PM");
  });

  it("enforces restaurant table capacity", async () => {
    const engine = new InMemoryBookingEngine();
    engine.resources = [
      {
        id: "table-2",
        business_id: BIZ_ID,
        staff_id: null,
        name: "Table T2 (2-Seater)",
        resource_type: "TABLE",
        capacity: 2,
        quantity: 1,
        base_price_override: 0,
        booking_mode_override: null,
        is_active: true,
        metadata: {},
      },
    ];

    const res = await engine.createBooking({
      businessId: BIZ_ID,
      resourceId: "table-2",
      source: "AI",
      startAt: "2026-12-12T14:00:00.000Z",
      endAt: "2026-12-12T15:30:00.000Z",
      partySize: 5,
      customerName: "Karan",
      customerPhone: "9876500011",
    });

    expect(res.ok).toBe(false);
    expect(res.error).toBe("CAPACITY_EXCEEDED");
  });

  it("releases expired temporary holds automatically so subsequent bookings succeed", async () => {
    const engine = new InMemoryBookingEngine();
    const docId = "doc-verma";
    engine.resources = [
      {
        id: docId,
        business_id: BIZ_ID,
        staff_id: null,
        name: "Dr. Verma",
        resource_type: "DOCTOR",
        capacity: 1,
        quantity: 1,
        base_price_override: 600,
        booking_mode_override: null,
        is_active: true,
        metadata: {},
      },
    ];

    const t0 = new Date("2026-12-10T04:00:00.000Z");
    const holdRes = await engine.createHold({
      businessId: BIZ_ID,
      resourceId: docId,
      startAt: "2026-12-10T05:00:00.000Z",
      endAt: "2026-12-10T05:30:00.000Z",
      ttlMs: 60_000, // 1 min
      now: t0,
    });
    expect(holdRes.ok).toBe(true);

    // Within 30 seconds, another booking is blocked by the hold
    const blocked = await engine.createBooking({
      businessId: BIZ_ID,
      resourceId: docId,
      source: "WALK_IN",
      startAt: "2026-12-10T05:00:00.000Z",
      endAt: "2026-12-10T05:30:00.000Z",
      customerName: "Walk-in Patient",
      customerPhone: "9999900000",
      now: new Date(t0.getTime() + 30_000),
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toBe("SLOT_CONFLICT");

    // After 2 minutes, the hold expired and walk-in booking succeeds
    const allowed = await engine.createBooking({
      businessId: BIZ_ID,
      resourceId: docId,
      source: "WALK_IN",
      startAt: "2026-12-10T05:00:00.000Z",
      endAt: "2026-12-10T05:30:00.000Z",
      customerName: "Walk-in Patient",
      customerPhone: "9999900000",
      now: new Date(t0.getTime() + 120_000),
    });
    expect(allowed.ok).toBe(true);
    expect(allowed.booking?.status).toBe("CONFIRMED");
  });

  it("supports HYBRID booking mode (per-resource/service owner approval vs auto-confirm)", async () => {
    const engine = new InMemoryBookingEngine();
    engine.defaultMode = "HYBRID";
    engine.resources = [
      {
        id: "vip-suite",
        business_id: BIZ_ID,
        staff_id: null,
        name: "Presidential Suite",
        resource_type: "ROOM",
        capacity: 4,
        quantity: 1,
        base_price_override: 15000,
        booking_mode_override: "OWNER_APPROVAL",
        is_active: true,
        metadata: {},
      },
      {
        id: "std-room",
        business_id: BIZ_ID,
        staff_id: null,
        name: "Standard Room",
        resource_type: "ROOM",
        capacity: 2,
        quantity: 2,
        base_price_override: 2500,
        booking_mode_override: "AUTO_CONFIRM",
        is_active: true,
        metadata: {},
      },
    ];

    const vipRes = await engine.createBooking({
      businessId: BIZ_ID,
      resourceId: "vip-suite",
      source: "AI",
      startAt: "2026-12-20T08:30:00.000Z",
      endAt: "2026-12-21T05:30:00.000Z",
      customerName: "Guest A",
      customerPhone: "9111111111",
    });
    const stdRes = await engine.createBooking({
      businessId: BIZ_ID,
      resourceId: "std-room",
      source: "AI",
      startAt: "2026-12-20T08:30:00.000Z",
      endAt: "2026-12-21T05:30:00.000Z",
      customerName: "Guest B",
      customerPhone: "9222222222",
    });

    expect(vipRes.booking?.status).toBe("PENDING");
    expect(vipRes.booking?.approval_required).toBe(true);
    expect(stdRes.booking?.status).toBe("CONFIRMED");
    expect(stdRes.booking?.approval_required).toBe(false);
  });
});
