import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .min(8, "Enter a valid phone number")
    .max(20, "Phone number is too long"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const businessCategoryEnum = z.enum([
  "CLINIC",
  "HOTEL",
  "SALON",
  "RESTAURANT",
  "COACHING",
  "CONSULTANCY",
  "OTHER",
]);

export const bookingModeEnum = z.enum([
  "AUTO_CONFIRM",
  "OWNER_APPROVAL",
  "HYBRID",
]);

export const bookingSourceEnum = z.enum([
  "AI",
  "PHONE",
  "WALK_IN",
  "WEBSITE",
  "WHATSAPP",
  "MANUAL",
  "EXTERNAL",
]);

export const businessProfileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens"),
  category: businessCategoryEnum,
  description: z.string().trim().max(2000).optional().nullable(),
  phone: z.string().trim().min(7).max(25).optional().nullable(),
  email: z.string().trim().email().optional().or(z.literal("")).nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  state: z.string().trim().max(100).optional().nullable(),
  country: z.string().trim().max(100).default("India"),
  timezone: z.string().trim().default("Asia/Kolkata"),
  logo_url: z.string().trim().url().optional().or(z.literal("")).nullable(),
  website_url: z.string().trim().url().optional().or(z.literal("")).nullable(),
});

export const serviceSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional().nullable(),
  category_label: z.string().trim().max(80).optional().nullable(),
  duration_minutes: z.coerce.number().int().min(5).max(14400),
  price_amount: z.coerce.number().min(0).max(10000000),
  currency: z.string().trim().default("INR"),
  booking_mode_override: z.enum(["AUTO_CONFIRM", "OWNER_APPROVAL"]).nullable().optional(),
  is_active: z.boolean().default(true),
});

export const staffSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  role_title: z.string().trim().max(100).optional().nullable(),
  specialization: z.string().trim().max(120).optional().nullable(),
  bio: z.string().trim().max(1000).optional().nullable(),
  phone: z.string().trim().max(25).optional().nullable(),
  email: z.string().trim().email().optional().or(z.literal("")).nullable(),
  is_active: z.boolean().default(true),
});

export const resourceSchema = z.object({
  id: z.string().uuid().optional(),
  staff_id: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(2).max(120),
  resource_type: z.enum([
    "DOCTOR",
    "ROOM",
    "TABLE",
    "STAFF_STATION",
    "CONSULTANT",
    "GENERIC",
  ]),
  capacity: z.coerce.number().int().min(1).max(500).default(1),
  quantity: z.coerce.number().int().min(1).max(500).default(1),
  base_price_override: z.coerce.number().min(0).nullable().optional(),
  booking_mode_override: z.enum(["AUTO_CONFIRM", "OWNER_APPROVAL"]).nullable().optional(),
  is_active: z.boolean().default(true),
});

export const createBookingSchema = z.object({
  businessId: z.string().uuid(),
  resourceId: z.string().uuid().nullable().optional(),
  staffId: z.string().uuid().nullable().optional(),
  source: bookingSourceEnum.default("MANUAL"),
  startAt: z.string().datetime({ offset: true }),
  endAt: z.string().datetime({ offset: true }),
  checkInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  checkOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  partySize: z.coerce.number().int().min(1).max(200).default(1),
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z.string().trim().min(7).max(25),
  customerEmail: z.string().trim().email().optional().or(z.literal("")).nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  specialRequests: z.string().trim().max(1000).optional().nullable(),
  holdToken: z.string().uuid().nullable().optional(),
  forceStatus: z.enum(["CONFIRMED", "PENDING"]).nullable().optional(),
  items: z
    .array(
      z.object({
        service_id: z.string().uuid(),
        quantity: z.coerce.number().int().min(1).max(50).default(1),
      })
    )
    .default([]),
});

export const customerLookupSchema = z.object({
  businessSlug: z.string().trim().min(2).max(80),
  bookingRef: z.string().trim().min(4).max(32),
  phoneLast4OrFull: z.string().trim().min(4).max(25),
});

export const aiChatRequestSchema = z.object({
  businessSlug: z.string().trim().min(2).max(80),
  sessionToken: z.string().trim().min(8).max(120),
  message: z.string().trim().min(1).max(2000),
  preferredLanguage: z.enum(["en", "hi"]).optional(),
});

export const supportRequestSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(3000),
});
