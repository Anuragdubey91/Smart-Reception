export type BusinessCategory =
  | "CLINIC"
  | "HOTEL"
  | "SALON"
  | "RESTAURANT"
  | "COACHING"
  | "CONSULTANCY"
  | "OTHER";

export type MemberRole = "OWNER" | "ADMIN" | "MANAGER" | "RECEPTIONIST" | "STAFF";

export type BookingMode = "AUTO_CONFIRM" | "OWNER_APPROVAL" | "HYBRID";

export type BookingSource =
  | "AI"
  | "PHONE"
  | "WALK_IN"
  | "WEBSITE"
  | "WHATSAPP"
  | "MANUAL"
  | "EXTERNAL";

export type BookingStatus =
  | "HOLD"
  | "PENDING"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "REJECTED"
  | "EXPIRED"
  | "NO_SHOW";

export type ResourceType =
  | "DOCTOR"
  | "ROOM"
  | "TABLE"
  | "STAFF_STATION"
  | "CONSULTANT"
  | "GENERIC";

export type PlanTier = "STARTER" | "GROWTH" | "PRO" | "ENTERPRISE";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  is_platform_admin: boolean;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Business {
  id: string;
  owner_id: string;
  slug: string;
  name: string;
  category: BusinessCategory;
  description: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string;
  timezone: string;
  logo_url: string | null;
  website_url: string | null;
  status: "ACTIVE" | "SUSPENDED" | "DRAFT";
  onboarding_step: number;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface BusinessHours {
  id: string;
  business_id: string;
  day_of_week: number; // 0 = Sunday .. 6 = Saturday
  is_closed: boolean;
  open_time: string; // HH:MM
  close_time: string; // HH:MM
  break_start: string | null;
  break_end: string | null;
}

export interface BusinessSettings {
  id: string;
  business_id: string;
  default_booking_mode: BookingMode;
  supported_languages: string[];
  default_language: string;
  ai_enabled: boolean;
  ai_provider: "GEMINI" | "GROQ";
  ai_persona_name: string;
  ai_welcome_en: string;
  ai_welcome_hi: string;
  ai_custom_instructions: string | null;
  emergency_closed: boolean;
  emergency_closure_reason: string | null;
  hold_ttl_minutes: number;
  reminder_hours_before: number;
  currency: string;
  whatsapp_enabled: boolean;
  email_notifications_enabled: boolean;
}

export interface ServiceItem {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  category_label: string | null;
  duration_minutes: number;
  price_amount: number;
  currency: string;
  booking_mode_override: BookingMode | null;
  is_active: boolean;
  sort_order: number;
  metadata: Record<string, unknown>;
}

export interface StaffMember {
  id: string;
  business_id: string;
  user_id: string | null;
  name: string;
  role_title: string | null;
  specialization: string | null;
  bio: string | null;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  metadata: Record<string, unknown>;
}

export interface ResourceItem {
  id: string;
  business_id: string;
  staff_id: string | null;
  name: string;
  resource_type: ResourceType;
  capacity: number;
  quantity: number;
  base_price_override: number | null;
  booking_mode_override: BookingMode | null;
  is_active: boolean;
  metadata: Record<string, unknown>;
}

export interface AvailabilityRule {
  id: string;
  business_id: string;
  resource_id: string | null;
  staff_id: string | null;
  day_of_week: number;
  start_time: string;
  end_time: string;
  slot_interval_minutes: number;
  is_active: boolean;
}

export interface AvailabilityException {
  id: string;
  business_id: string;
  resource_id: string | null;
  exception_date: string; // YYYY-MM-DD
  start_time: string | null;
  end_time: string | null;
  is_closed: boolean;
  price_multiplier: number | null;
  custom_price: number | null;
  reason: string | null;
}

export interface CustomerRecord {
  id: string;
  business_id: string;
  full_name: string;
  phone: string;
  email: string | null;
  preferred_language: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookingRecord {
  id: string;
  business_id: string;
  booking_ref: string;
  customer_id: string | null;
  resource_id: string | null;
  staff_id: string | null;
  source: BookingSource;
  status: BookingStatus;
  approval_required: boolean;
  start_at: string;
  end_at: string;
  check_in_date: string | null;
  check_out_date: string | null;
  party_size: number;
  total_amount: number;
  currency: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  notes: string | null;
  special_requests: string | null;
  cancellation_reason: string | null;
  confirmed_at: string | null;
  cancelled_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookingHoldRecord {
  id: string;
  business_id: string;
  resource_id: string | null;
  hold_token: string;
  customer_phone: string | null;
  start_at: string;
  end_at: string;
  party_size: number;
  expires_at: string;
  released_at: string | null;
  booking_id: string | null;
  created_at: string;
}

export interface BusinessFAQ {
  id: string;
  business_id: string;
  question: string;
  answer: string;
  language: "en" | "hi" | "both";
  is_active: boolean;
  sort_order: number;
}
