import type {
  AvailabilityException,
  AvailabilityRule,
  BookingHoldRecord,
  BookingRecord,
  BusinessCategory,
  BusinessHours,
  ResourceItem,
  ServiceItem,
} from "@/types/domain";

export interface AvailabilitySlot {
  startAt: string; // ISO string
  endAt: string;   // ISO string
  label: string;   // e.g., "10:00 AM - 10:30 AM" or "2026-12-10 to 2026-12-12"
  resourceId: string;
  resourceName: string;
  availableUnits: number;
  priceAmount: number;
  currency: string;
}

export interface AvailabilityQueryInput {
  category: BusinessCategory;
  date: string; // YYYY-MM-DD (for hotel, check-in date)
  checkOutDate?: string; // YYYY-MM-DD (for hotel)
  partySize?: number;
  durationMinutes?: number;
  resourceId?: string | null;
  timezone?: string;
  emergencyClosed?: boolean;
  businessHours: BusinessHours[];
  resources: ResourceItem[];
  services: ServiceItem[];
  rules: AvailabilityRule[];
  exceptions: AvailabilityException[];
  existingBookings: Pick<
    BookingRecord,
    "id" | "resource_id" | "start_at" | "end_at" | "status" | "party_size"
  >[];
  activeHolds: Pick<
    BookingHoldRecord,
    "id" | "resource_id" | "start_at" | "end_at" | "expires_at" | "released_at" | "booking_id"
  >[];
  now?: Date;
}

const ACTIVE_BOOKING_STATUSES = new Set(["CONFIRMED", "PENDING", "HOLD"]);

export function rangesOverlap(
  aStartMs: number,
  aEndMs: number,
  bStartMs: number,
  bEndMs: number
): boolean {
  return aStartMs < bEndMs && aEndMs > bStartMs;
}

function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatMinutes12h(totalMins: number): string {
  const h24 = Math.floor(totalMins / 60) % 24;
  const m = totalMins % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

function toIsoOnDate(dateStr: string, minutesFromMidnight: number): string {
  const h = Math.floor(minutesFromMidnight / 60);
  const m = minutesFromMidnight % 60;
  const hh = String(h).padStart(2, "0");
  const mm = String(m).padStart(2, "0");
  // Store in UTC-compatible ISO offset for Asia/Kolkata (+05:30) or Z
  return new Date(`${dateStr}T${hh}:${mm}:00+05:30`).toISOString();
}

export function countOverlappingUsage(
  resourceId: string,
  startMs: number,
  endMs: number,
  existingBookings: AvailabilityQueryInput["existingBookings"],
  activeHolds: AvailabilityQueryInput["activeHolds"],
  now: Date
): number {
  let count = 0;
  for (const b of existingBookings) {
    if (b.resource_id !== resourceId) continue;
    if (!ACTIVE_BOOKING_STATUSES.has(b.status)) continue;
    const bs = new Date(b.start_at).getTime();
    const be = new Date(b.end_at).getTime();
    if (rangesOverlap(startMs, endMs, bs, be)) {
      count += 1;
    }
  }

  for (const h of activeHolds) {
    if (h.resource_id !== resourceId) continue;
    if (h.released_at || h.booking_id) continue;
    if (new Date(h.expires_at).getTime() <= now.getTime()) continue;
    const hs = new Date(h.start_at).getTime();
    const he = new Date(h.end_at).getTime();
    if (rangesOverlap(startMs, endMs, hs, he)) {
      count += 1;
    }
  }
  return count;
}

function computeHotelAvailability(input: AvailabilityQueryInput): AvailabilitySlot[] {
  const checkIn = input.date;
  const checkOut = input.checkOutDate || addDays(checkIn, 1);
  if (checkOut <= checkIn) return [];

  const now = input.now ?? new Date();
  const partySize = input.partySize ?? 1;
  const startMs = new Date(`${checkIn}T14:00:00+05:30`).getTime();
  const endMs = new Date(`${checkOut}T11:00:00+05:30`).getTime();
  const nights = Math.max(
    1,
    Math.round(
      (new Date(`${checkOut}T00:00:00Z`).getTime() -
        new Date(`${checkIn}T00:00:00Z`).getTime()) /
        86_400_000
    )
  );

  const slots: AvailabilitySlot[] = [];

  for (const res of input.resources) {
    if (!res.is_active) continue;
    if (input.resourceId && res.id !== input.resourceId) continue;
    if (res.capacity < partySize) continue;

    // Check closed exceptions across stay nights
    let isBlocked = false;
    let totalStayPrice = 0;
    const baseNightRate =
      res.base_price_override ?? input.services[0]?.price_amount ?? 0;

    for (let i = 0; i < nights; i++) {
      const nightDate = addDays(checkIn, i);
      const ex = input.exceptions.find(
        (e) =>
          e.exception_date === nightDate &&
          (e.resource_id === null || e.resource_id === res.id)
      );
      if (ex?.is_closed) {
        isBlocked = true;
        break;
      }
      if (ex?.custom_price !== null && ex?.custom_price !== undefined) {
        totalStayPrice += Number(ex.custom_price);
      } else if (ex?.price_multiplier) {
        totalStayPrice += baseNightRate * Number(ex.price_multiplier);
      } else {
        totalStayPrice += baseNightRate;
      }
    }

    if (isBlocked) continue;

    const used = countOverlappingUsage(
      res.id,
      startMs,
      endMs,
      input.existingBookings,
      input.activeHolds,
      now
    );
    const availableUnits = Math.max(0, res.quantity - used);
    if (availableUnits <= 0) continue;

    slots.push({
      startAt: new Date(startMs).toISOString(),
      endAt: new Date(endMs).toISOString(),
      label: `${checkIn} → ${checkOut} (${nights} ${nights === 1 ? "night" : "nights"})`,
      resourceId: res.id,
      resourceName: res.name,
      availableUnits,
      priceAmount: Math.round(totalStayPrice * 100) / 100,
      currency: input.services[0]?.currency ?? "INR",
    });
  }

  return slots;
}

function computeTimeSlotAvailability(input: AvailabilityQueryInput): AvailabilitySlot[] {
  const now = input.now ?? new Date();
  const partySize = input.partySize ?? 1;
  const targetDate = new Date(`${input.date}T00:00:00Z`);
  if (Number.isNaN(targetDate.getTime())) return [];
  const dayOfWeek = targetDate.getUTCDay();

  // Business-wide exception closure check
  const bizClosedEx = input.exceptions.find(
    (e) => e.exception_date === input.date && e.resource_id === null && e.is_closed && !e.start_time
  );
  if (bizClosedEx) return [];

  const dayHours = input.businessHours.find((h) => h.day_of_week === dayOfWeek);
  if (dayHours && dayHours.is_closed) return [];

  const defaultDuration =
    input.durationMinutes ??
    (input.category === "RESTAURANT"
      ? 90
      : input.services[0]?.duration_minutes ?? 30);

  const slots: AvailabilitySlot[] = [];

  for (const res of input.resources) {
    if (!res.is_active) continue;
    if (input.resourceId && res.id !== input.resourceId) continue;

    if (res.resource_type === "TABLE" && partySize > res.capacity) {
      continue;
    }

    const resClosedEx = input.exceptions.find(
      (e) => e.exception_date === input.date && e.resource_id === res.id && e.is_closed && !e.start_time
    );
    if (resClosedEx) continue;

    const resourceRules = input.rules.filter(
      (r) =>
        r.is_active &&
        r.day_of_week === dayOfWeek &&
        (r.resource_id === res.id || (r.resource_id === null && r.staff_id === res.staff_id))
    );

    const windows =
      resourceRules.length > 0
        ? resourceRules.map((r) => ({
            startMin: parseTimeToMinutes(r.start_time),
            endMin: parseTimeToMinutes(r.end_time),
            stepMin: r.slot_interval_minutes || 30,
          }))
        : [
            {
              startMin: parseTimeToMinutes(dayHours?.open_time ?? "09:00"),
              endMin: parseTimeToMinutes(dayHours?.close_time ?? "18:00"),
              stepMin: Math.min(defaultDuration, 30),
            },
          ];

    const breakStartMin = dayHours?.break_start
      ? parseTimeToMinutes(dayHours.break_start)
      : null;
    const breakEndMin = dayHours?.break_end
      ? parseTimeToMinutes(dayHours.break_end)
      : null;

    const unitPrice =
      res.base_price_override ?? input.services[0]?.price_amount ?? 0;
    const currency = input.services[0]?.currency ?? "INR";

    for (const win of windows) {
      for (
        let startMin = win.startMin;
        startMin + defaultDuration <= win.endMin;
        startMin += win.stepMin
      ) {
        const endMin = startMin + defaultDuration;

        if (
          breakStartMin !== null &&
          breakEndMin !== null &&
          rangesOverlap(startMin, endMin, breakStartMin, breakEndMin)
        ) {
          continue;
        }

        const startAt = toIsoOnDate(input.date, startMin);
        const endAt = toIsoOnDate(input.date, endMin);
        const startMs = new Date(startAt).getTime();
        const endMs = new Date(endAt).getTime();

        // Skip partial-day exception closures
        const partialEx = input.exceptions.find(
          (e) =>
            e.exception_date === input.date &&
            e.is_closed &&
            (e.resource_id === null || e.resource_id === res.id) &&
            e.start_time &&
            e.end_time &&
            rangesOverlap(
              startMin,
              endMin,
              parseTimeToMinutes(e.start_time),
              parseTimeToMinutes(e.end_time)
            )
        );
        if (partialEx) continue;

        const used = countOverlappingUsage(
          res.id,
          startMs,
          endMs,
          input.existingBookings,
          input.activeHolds,
          now
        );
        const availableUnits = Math.max(0, res.quantity - used);
        if (availableUnits <= 0) continue;

        slots.push({
          startAt,
          endAt,
          label: `${formatMinutes12h(startMin)} - ${formatMinutes12h(endMin)}`,
          resourceId: res.id,
          resourceName: res.name,
          availableUnits,
          priceAmount: unitPrice,
          currency,
        });
      }
    }
  }

  return slots;
}

export function calculateAvailableSlots(
  input: AvailabilityQueryInput
): AvailabilitySlot[] {
  if (input.emergencyClosed) return [];

  if (input.category === "HOTEL") {
    return computeHotelAvailability(input);
  }
  return computeTimeSlotAvailability(input);
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
