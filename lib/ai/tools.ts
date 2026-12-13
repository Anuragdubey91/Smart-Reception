import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  createBookingHold,
  createOrConfirmBooking,
  getAvailabilityForBusiness,
  rescheduleBooking,
  updateBookingStatus,
} from "@/lib/booking/engine";

export interface AIToolSpec {
  name: string;
  description: string;
  parametersJsonSchema: Record<string, unknown>;
}

export const AI_TOOL_SPECS: AIToolSpec[] = [
  {
    name: "get_business_info",
    description:
      "Get verified business profile, working hours, address, contact info, emergency closure status, and FAQs.",
    parametersJsonSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "get_services",
    description:
      "List active services, durations, and available doctors/rooms/tables/staff resources for this business.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        category: { type: "string", description: "Optional category filter" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_pricing",
    description:
      "Get authoritative pricing for services and resources, including seasonal pricing if a date is specified.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        serviceName: { type: "string", description: "Optional service or room name filter" },
        date: { type: "string", description: "Optional date YYYY-MM-DD" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "check_availability",
    description:
      "Check real-time available slots or hotel room dates from the central booking database.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        date: { type: "string", description: "Target date or check-in date in YYYY-MM-DD format" },
        checkOutDate: { type: "string", description: "Optional check-out date YYYY-MM-DD for hotels" },
        resourceId: { type: "string", description: "Optional resource UUID (doctor, room, table, stylist)" },
        resourceName: { type: "string", description: "Optional doctor/room/table/staff name if UUID unknown" },
        serviceId: { type: "string", description: "Optional service UUID" },
        partySize: { type: "integer", description: "Number of guests (default 1)" },
      },
      required: ["date"],
      additionalProperties: false,
    },
  },
  {
    name: "create_booking_hold",
    description:
      "Place a short temporary hold on an available slot while collecting final customer confirmation.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        resourceId: { type: "string", description: "Resource UUID" },
        startAt: { type: "string", description: "ISO 8601 start timestamp" },
        endAt: { type: "string", description: "ISO 8601 end timestamp" },
        partySize: { type: "integer" },
        customerPhone: { type: "string" },
      },
      required: ["resourceId", "startAt", "endAt"],
      additionalProperties: false,
    },
  },
  {
    name: "confirm_booking",
    description:
      "Create and confirm a booking ONLY AFTER the customer has explicitly confirmed all details and provided name and phone.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        resourceId: { type: "string" },
        serviceIds: { type: "array", items: { type: "string" } },
        startAt: { type: "string", description: "ISO 8601 start timestamp" },
        endAt: { type: "string", description: "ISO 8601 end timestamp" },
        checkInDate: { type: "string" },
        checkOutDate: { type: "string" },
        partySize: { type: "integer" },
        customerName: { type: "string" },
        customerPhone: { type: "string" },
        customerEmail: { type: "string" },
        specialRequests: { type: "string" },
        holdToken: { type: "string" },
        customerConfirmed: {
          type: "boolean",
          description: "Must be true only after customer explicitly confirmed the summary.",
        },
      },
      required: ["startAt", "endAt", "customerName", "customerPhone", "customerConfirmed"],
      additionalProperties: false,
    },
  },
  {
    name: "request_booking_approval",
    description:
      "Submit a booking request for owner approval when the business or service requires manual approval. Only call after customer confirms details.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        resourceId: { type: "string" },
        serviceIds: { type: "array", items: { type: "string" } },
        startAt: { type: "string" },
        endAt: { type: "string" },
        partySize: { type: "integer" },
        customerName: { type: "string" },
        customerPhone: { type: "string" },
        customerEmail: { type: "string" },
        notes: { type: "string" },
        holdToken: { type: "string" },
        customerConfirmed: { type: "boolean" },
      },
      required: ["startAt", "endAt", "customerName", "customerPhone", "customerConfirmed"],
      additionalProperties: false,
    },
  },
  {
    name: "get_booking_details",
    description:
      "Look up an existing booking status using both booking reference ID and customer phone verification.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        bookingRef: { type: "string", description: "Booking reference like SR-AB12CD" },
        customerPhone: { type: "string", description: "Customer phone or last 4 digits for verification" },
      },
      required: ["bookingRef", "customerPhone"],
      additionalProperties: false,
    },
  },
  {
    name: "request_cancellation",
    description:
      "Cancel a verified customer booking after confirming bookingRef, customerPhone, and explicit customer confirmation.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        bookingRef: { type: "string" },
        customerPhone: { type: "string" },
        reason: { type: "string" },
        customerConfirmed: { type: "boolean" },
      },
      required: ["bookingRef", "customerPhone", "customerConfirmed"],
      additionalProperties: false,
    },
  },
  {
    name: "request_rescheduling",
    description:
      "Reschedule a verified customer booking to a new available start/end time after customer confirms.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        bookingRef: { type: "string" },
        customerPhone: { type: "string" },
        newStartAt: { type: "string" },
        newEndAt: { type: "string" },
        newResourceId: { type: "string" },
        customerConfirmed: { type: "boolean" },
      },
      required: ["bookingRef", "customerPhone", "newStartAt", "newEndAt", "customerConfirmed"],
      additionalProperties: false,
    },
  },
];

function phoneMatches(storedPhone: string, providedPhone: string): boolean {
  const cleanStored = storedPhone.replace(/\D/g, "");
  const cleanProvided = providedPhone.replace(/\D/g, "");
  if (cleanProvided.length < 4 || cleanStored.length < 4) return false;
  return (
    cleanStored === cleanProvided ||
    cleanStored.endsWith(cleanProvided) ||
    cleanProvided.endsWith(cleanStored)
  );
}

export async function executeAITool(
  businessId: string,
  toolName: string,
  rawArgs: unknown
): Promise<Record<string, unknown>> {
  const supabase = createAdminSupabaseClient();
  const args = (rawArgs && typeof rawArgs === "object" ? rawArgs : {}) as Record<string, unknown>;

  switch (toolName) {
    case "get_business_info": {
      const [bizRes, hoursRes, settingsRes, faqsRes] = await Promise.all([
        supabase
          .from("businesses")
          .select("id, name, category, description, phone, email, address, city, state, country, timezone, status")
          .eq("id", businessId)
          .single(),
        supabase
          .from("business_hours")
          .select("day_of_week, is_closed, open_time, close_time, break_start, break_end")
          .eq("business_id", businessId)
          .order("day_of_week"),
        supabase
          .from("business_settings")
          .select("default_booking_mode, supported_languages, emergency_closed, emergency_closure_reason, currency")
          .eq("business_id", businessId)
          .single(),
        supabase
          .from("business_faqs")
          .select("question, answer, language")
          .eq("business_id", businessId)
          .eq("is_active", true)
          .order("sort_order"),
      ]);

      return {
        business: bizRes.data,
        workingHours: hoursRes.data ?? [],
        settings: settingsRes.data,
        faqs: faqsRes.data ?? [],
      };
    }

    case "get_services": {
      const categoryFilter = typeof args.category === "string" ? args.category.toLowerCase() : null;
      const [servicesRes, resourcesRes, staffRes] = await Promise.all([
        supabase
          .from("services")
          .select("id, name, description, category_label, duration_minutes, price_amount, currency, booking_mode_override")
          .eq("business_id", businessId)
          .eq("is_active", true)
          .order("sort_order"),
        supabase
          .from("resources")
          .select("id, staff_id, name, resource_type, capacity, quantity, base_price_override, booking_mode_override")
          .eq("business_id", businessId)
          .eq("is_active", true),
        supabase
          .from("staff")
          .select("id, name, role_title, specialization")
          .eq("business_id", businessId)
          .eq("is_active", true),
      ]);

      const services = (servicesRes.data ?? []).filter((s) =>
        categoryFilter ? (s.category_label || "").toLowerCase().includes(categoryFilter) : true
      );

      return {
        services,
        resources: resourcesRes.data ?? [],
        staff: staffRes.data ?? [],
      };
    }

    case "get_pricing": {
      const filter = typeof args.serviceName === "string" ? args.serviceName.toLowerCase() : null;
      const date = typeof args.date === "string" ? args.date : null;

      const [servicesRes, resourcesRes, exceptionsRes] = await Promise.all([
        supabase
          .from("services")
          .select("id, name, duration_minutes, price_amount, currency")
          .eq("business_id", businessId)
          .eq("is_active", true),
        supabase
          .from("resources")
          .select("id, name, resource_type, capacity, base_price_override")
          .eq("business_id", businessId)
          .eq("is_active", true),
        date
          ? supabase
              .from("availability_exceptions")
              .select("resource_id, exception_date, price_multiplier, custom_price, is_closed, reason")
              .eq("business_id", businessId)
              .eq("exception_date", date)
          : Promise.resolve({ data: [] }),
      ]);

      const services = (servicesRes.data ?? []).filter((s) =>
        filter ? s.name.toLowerCase().includes(filter) : true
      );
      const resources = (resourcesRes.data ?? []).filter((r) =>
        filter ? r.name.toLowerCase().includes(filter) : true
      );

      return {
        services,
        resources,
        datePricingOverrides: exceptionsRes.data ?? [],
      };
    }

    case "check_availability": {
      const parsed = z
        .object({
          date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          checkOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
          resourceId: z.string().uuid().optional(),
          resourceName: z.string().optional(),
          serviceId: z.string().uuid().optional(),
          partySize: z.coerce.number().int().min(1).optional(),
        })
        .safeParse(args);

      if (!parsed.success) {
        return { ok: false, error: "Invalid availability parameters. Provide date in YYYY-MM-DD." };
      }

      let resolvedResourceId = parsed.data.resourceId ?? null;
      if (!resolvedResourceId && parsed.data.resourceName) {
        const { data: resList } = await supabase
          .from("resources")
          .select("id, name")
          .eq("business_id", businessId)
          .eq("is_active", true);
        const match = (resList ?? []).find((r) =>
          r.name.toLowerCase().includes(parsed.data.resourceName!.toLowerCase())
        );
        if (match) resolvedResourceId = match.id;
      }

      const result = await getAvailabilityForBusiness({
        businessId,
        date: parsed.data.date,
        checkOutDate: parsed.data.checkOutDate,
        resourceId: resolvedResourceId,
        serviceIds: parsed.data.serviceId ? [parsed.data.serviceId] : undefined,
        partySize: parsed.data.partySize ?? 1,
      });

      if (!result.ok) {
        return { ok: false, error: result.message };
      }

      return {
        ok: true,
        emergencyClosed: result.data?.emergencyClosed ?? false,
        emergencyReason: result.data?.emergencyReason ?? null,
        availableSlots: (result.data?.slots ?? []).slice(0, 20),
        totalSlotsFound: result.data?.slots.length ?? 0,
      };
    }

    case "create_booking_hold": {
      const parsed = z
        .object({
          resourceId: z.string().uuid(),
          startAt: z.string(),
          endAt: z.string(),
          partySize: z.coerce.number().int().min(1).default(1),
          customerPhone: z.string().optional(),
        })
        .safeParse(args);

      if (!parsed.success) {
        return { ok: false, error: "Invalid hold parameters." };
      }

      const holdRes = await createBookingHold({
        businessId,
        resourceId: parsed.data.resourceId,
        startAt: parsed.data.startAt,
        endAt: parsed.data.endAt,
        partySize: parsed.data.partySize,
        customerPhone: parsed.data.customerPhone,
      });

      return holdRes.ok
        ? { ok: true, ...holdRes.data }
        : { ok: false, error: holdRes.error, message: holdRes.message };
    }

    case "confirm_booking":
    case "request_booking_approval": {
      const parsed = z
        .object({
          resourceId: z.string().uuid().optional(),
          serviceIds: z.array(z.string().uuid()).optional(),
          startAt: z.string(),
          endAt: z.string(),
          checkInDate: z.string().optional(),
          checkOutDate: z.string().optional(),
          partySize: z.coerce.number().int().min(1).default(1),
          customerName: z.string().min(2),
          customerPhone: z.string().min(7),
          customerEmail: z.string().email().optional(),
          specialRequests: z.string().optional(),
          notes: z.string().optional(),
          holdToken: z.string().uuid().optional(),
          customerConfirmed: z.boolean(),
        })
        .safeParse(args);

      if (!parsed.success) {
        return {
          ok: false,
          error: "VALIDATION_ERROR",
          message: "Missing required customer name, phone, or timestamps.",
        };
      }

      if (!parsed.data.customerConfirmed) {
        return {
          ok: false,
          error: "CONFIRMATION_REQUIRED",
          message:
            "You must first ask the customer to explicitly confirm the booking summary before creating the booking.",
        };
      }

      const bookingRes = await createOrConfirmBooking({
        businessId,
        resourceId: parsed.data.resourceId ?? null,
        source: "AI",
        startAt: parsed.data.startAt,
        endAt: parsed.data.endAt,
        checkInDate: parsed.data.checkInDate ?? null,
        checkOutDate: parsed.data.checkOutDate ?? null,
        partySize: parsed.data.partySize,
        customerName: parsed.data.customerName,
        customerPhone: parsed.data.customerPhone,
        customerEmail: parsed.data.customerEmail ?? null,
        notes: parsed.data.notes ?? null,
        specialRequests: parsed.data.specialRequests ?? null,
        holdToken: parsed.data.holdToken ?? null,
        items: (parsed.data.serviceIds ?? []).map((id) => ({ service_id: id, quantity: 1 })),
        forceStatus: toolName === "request_booking_approval" ? "PENDING" : null,
      });

      if (!bookingRes.ok || !bookingRes.data) {
        return {
          ok: false,
          error: bookingRes.error,
          message: bookingRes.message,
        };
      }

      const b = bookingRes.data.booking;
      return {
        ok: true,
        bookingRef: b.booking_ref,
        status: b.status,
        approvalRequired: b.approval_required,
        startAt: b.start_at,
        endAt: b.end_at,
        totalAmount: b.total_amount,
        currency: b.currency,
      };
    }

    case "get_booking_details": {
      const parsed = z
        .object({
          bookingRef: z.string().min(4),
          customerPhone: z.string().min(4),
        })
        .safeParse(args);

      if (!parsed.success) {
        return { ok: false, error: "Provide bookingRef and customerPhone." };
      }

      const { data: booking } = await supabase
        .from("bookings")
        .select("id, booking_ref, status, start_at, end_at, party_size, total_amount, currency, customer_name, customer_phone, resource_id")
        .eq("business_id", businessId)
        .eq("booking_ref", parsed.data.bookingRef.trim().toUpperCase())
        .single();

      if (!booking || !phoneMatches(booking.customer_phone, parsed.data.customerPhone)) {
        return {
          ok: false,
          error: "NOT_FOUND_OR_UNVERIFIED",
          message: "No matching booking found for that reference ID and phone number.",
        };
      }

      return {
        ok: true,
        booking: {
          bookingRef: booking.booking_ref,
          status: booking.status,
          startAt: booking.start_at,
          endAt: booking.end_at,
          partySize: booking.party_size,
          totalAmount: booking.total_amount,
          currency: booking.currency,
          customerName: booking.customer_name,
        },
      };
    }

    case "request_cancellation": {
      const parsed = z
        .object({
          bookingRef: z.string().min(4),
          customerPhone: z.string().min(4),
          reason: z.string().optional(),
          customerConfirmed: z.boolean(),
        })
        .safeParse(args);

      if (!parsed.success || !parsed.data.customerConfirmed) {
        return {
          ok: false,
          error: "CONFIRMATION_REQUIRED",
          message: "Booking ref, phone verification, and explicit customer confirmation are required.",
        };
      }

      const { data: booking } = await supabase
        .from("bookings")
        .select("id, customer_phone, status")
        .eq("business_id", businessId)
        .eq("booking_ref", parsed.data.bookingRef.trim().toUpperCase())
        .single();

      if (!booking || !phoneMatches(booking.customer_phone, parsed.data.customerPhone)) {
        return { ok: false, error: "VERIFICATION_FAILED", message: "Booking reference or phone did not match." };
      }

      const res = await updateBookingStatus({
        businessId,
        bookingId: booking.id,
        status: "CANCELLED",
        reason: parsed.data.reason || "Cancelled by customer via AI receptionist",
        actorType: "AI",
      });

      return res.ok
        ? { ok: true, bookingRef: res.data?.booking.booking_ref, status: "CANCELLED" }
        : { ok: false, error: res.error, message: res.message };
    }

    case "request_rescheduling": {
      const parsed = z
        .object({
          bookingRef: z.string().min(4),
          customerPhone: z.string().min(4),
          newStartAt: z.string(),
          newEndAt: z.string(),
          newResourceId: z.string().uuid().optional(),
          customerConfirmed: z.boolean(),
        })
        .safeParse(args);

      if (!parsed.success || !parsed.data.customerConfirmed) {
        return {
          ok: false,
          error: "CONFIRMATION_REQUIRED",
          message: "Booking ref, phone verification, new time, and customer confirmation are required.",
        };
      }

      const { data: booking } = await supabase
        .from("bookings")
        .select("id, customer_phone")
        .eq("business_id", businessId)
        .eq("booking_ref", parsed.data.bookingRef.trim().toUpperCase())
        .single();

      if (!booking || !phoneMatches(booking.customer_phone, parsed.data.customerPhone)) {
        return { ok: false, error: "VERIFICATION_FAILED", message: "Booking reference or phone did not match." };
      }

      const res = await rescheduleBooking({
        businessId,
        bookingId: booking.id,
        newStartAt: parsed.data.newStartAt,
        newEndAt: parsed.data.newEndAt,
        newResourceId: parsed.data.newResourceId ?? null,
        actorType: "AI",
      });

      return res.ok
        ? { ok: true, bookingRef: res.data?.booking.booking_ref, startAt: res.data?.booking.start_at, endAt: res.data?.booking.end_at }
        : { ok: false, error: res.error, message: res.message };
    }

    default:
      return { ok: false, error: "UNKNOWN_TOOL", message: `Tool ${toolName} is not allowed.` };
  }
}
