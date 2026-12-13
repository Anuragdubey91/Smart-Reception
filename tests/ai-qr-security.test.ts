import { describe, expect, it } from "vitest";
import { detectLanguage, sanitizeUntrustedCustomerInput } from "@/lib/ai/language";
import { generateBusinessQR, buildPublicBusinessUrl } from "@/lib/qr/generator";
import { checkRateLimit, resetRateLimitsForTests } from "@/lib/rate-limit";
import { canManageBookings, canManageCatalog } from "@/lib/auth/session";
import {
  aiChatRequestSchema,
  createBookingSchema,
  customerLookupSchema,
  registerSchema,
} from "@/lib/validation/schemas";

describe("AI Language Detection, QR Code, Rate Limiter, RBAC & Validation", () => {
  it("detects Devanagari Hindi, Hinglish, and English accurately", () => {
    expect(detectLanguage("कल डॉक्टर शर्मा उपलब्ध हैं?")).toBe("hi");
    expect(detectLanguage("Kal appointment milegi? Doctor ki fees kitni hai?")).toBe("hi");
    expect(detectLanguage("Haircut ke liye kitna charge hai?")).toBe("hi");
    expect(detectLanguage("Can I book a room for two nights?")).toBe("en");
    expect(detectLanguage("What are your opening hours?")).toBe("en");
  });

  it("sanitizes untrusted control characters from customer input", () => {
    const dirty = "Hello\u0000\u0007 world\nnext line";
    expect(sanitizeUntrustedCustomerInput(dirty)).toBe("Hello world\nnext line");
  });

  it("generates valid PNG data URL and SVG string for business QR codes", async () => {
    const url = buildPublicBusinessUrl("green-life-clinic", "https://smartreception.app");
    expect(url).toBe("https://smartreception.app/b/green-life-clinic");

    const qr = await generateBusinessQR(url);
    expect(qr.pngDataUrl.startsWith("data:image/png;base64,")).toBe(true);
    expect(qr.svgString).toContain("<svg");
  });

  it("enforces sliding-window rate limits", () => {
    resetRateLimitsForTests();
    for (let i = 0; i < 3; i++) {
      expect(checkRateLimit("ip-1", 3, 60_000).allowed).toBe(true);
    }
    const blocked = checkRateLimit("ip-1", 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("enforces role-based authorization helpers", () => {
    expect(canManageCatalog("OWNER")).toBe(true);
    expect(canManageCatalog("MANAGER")).toBe(true);
    expect(canManageCatalog("RECEPTIONIST")).toBe(false);
    expect(canManageBookings("RECEPTIONIST")).toBe(true);
    expect(canManageBookings("STAFF")).toBe(true);
    expect(canManageBookings(null)).toBe(false);
  });

  it("validates registration, bookings, customer lookup, and AI chat payloads via Zod", () => {
    expect(
      registerSchema.safeParse({
        fullName: "Dr Sharma",
        email: "sharma@clinic.in",
        phone: "+91 9876543210",
        password: "Password123!",
      }).success
    ).toBe(true);

    expect(
      registerSchema.safeParse({
        fullName: "A",
        email: "bad-email",
        phone: "12",
        password: "123",
      }).success
    ).toBe(false);

    expect(
      customerLookupSchema.safeParse({
        businessSlug: "green-life-clinic",
        bookingRef: "SR-1234AB",
        phoneLast4OrFull: "3210",
      }).success
    ).toBe(true);

    expect(
      aiChatRequestSchema.safeParse({
        businessSlug: "green-life-clinic",
        sessionToken: "session-token-12345",
        message: "Kal slot milega?",
      }).success
    ).toBe(true);

    expect(
      createBookingSchema.safeParse({
        businessId: "11111111-1111-4111-8111-111111111111",
        source: "PHONE",
        startAt: "2026-12-10T10:00:00+05:30",
        endAt: "2026-12-10T10:30:00+05:30",
        customerName: "Suresh",
        customerPhone: "9876543210",
      }).success
    ).toBe(true);
  });
});
