import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  Check,
  Clock,
  Globe,
  Languages,
  Lock,
  MessageSquare,
  QrCode,
  ShieldCheck,
  Stethoscope,
  Utensils,
  Scissors,
  Hotel,
  GraduationCap,
  Briefcase,
} from "lucide-react";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const CATEGORIES = [
  {
    icon: Stethoscope,
    name: "Clinics & Hospitals",
    desc: "Doctor-wise schedules, consultation fees, slot durations, follow-ups, and emergency closure controls.",
  },
  {
    icon: Hotel,
    name: "Hotels & Resorts",
    desc: "Room category inventory, check-in/check-out date overlap protection, guest capacity, and seasonal rates.",
  },
  {
    icon: Scissors,
    name: "Salons & Spas",
    desc: "Staff-wise availability, multi-service appointments, accurate service durations, and walk-in sync.",
  },
  {
    icon: Utensils,
    name: "Restaurants & Cafes",
    desc: "Table capacity management, party sizes, dining durations, and special guest requests.",
  },
  {
    icon: GraduationCap,
    name: "Coaching Centres",
    desc: "Counselor slots, batch demo bookings, fee inquiries, and automated reminders.",
  },
  {
    icon: Briefcase,
    name: "Consultancies & Others",
    desc: "Configurable advisors, consultation packages, approval rules, and custom schedules.",
  },
];

const PRICING_PLANS = [
  {
    name: "Starter",
    price: "₹1,499",
    period: "/month",
    desc: "For single-location clinics, salons, and studios getting started.",
    features: [
      "1 Business location & public URL",
      "Downloadable QR reception standee",
      "500 AI receptionist conversations / mo",
      "English & Hindi support",
      "Unified calendar & manual bookings",
    ],
    cta: "Start 14-day Trial",
    highlighted: false,
  },
  {
    name: "Growth",
    price: "₹3,499",
    period: "/month",
    desc: "For growing practices, restaurants, and boutique hotels.",
    features: [
      "Up to 15 resources (doctors, rooms, tables)",
      "2,500 AI receptionist conversations / mo",
      "Hybrid & owner-approval workflows",
      "Staff role-based access (up to 10 seats)",
      "Email notifications & WhatsApp-ready hooks",
    ],
    cta: "Start Growth Trial",
    highlighted: true,
  },
  {
    name: "Pro",
    price: "₹7,999",
    period: "/month",
    desc: "For multi-staff hospitals, resorts, and high-volume venues.",
    features: [
      "Unlimited resources & services",
      "10,000 AI receptionist conversations / mo",
      "Gemini + Groq automatic provider failover",
      "External booking webhook ingestion",
      "Full audit logs & priority onboarding",
    ],
    cta: "Choose Pro",
    highlighted: false,
  },
];

const FAQS = [
  {
    q: "How does Smart Reception prevent double bookings between phone calls and AI?",
    a: "Every booking source—AI receptionist, manual front-desk entry, walk-ins, website, and external webhooks—writes to the exact same PostgreSQL database using advisory transaction locks and atomic overlap checks.",
  },
  {
    q: "Can customers talk to the AI receptionist in Hindi and English?",
    a: "Yes. The receptionist automatically detects Devanagari Hindi, Romanized Hinglish, and English, and replies in the customer's preferred language using only verified business data.",
  },
  {
    q: "Can the AI ever invent prices or confirm unavailable slots?",
    a: "No. The AI receptionist is strictly bound to controlled backend tools (get_services, get_pricing, check_availability, confirm_booking). It cannot execute raw SQL or bypass booking validation.",
  },
  {
    q: "What if I want to approve certain bookings manually before confirmation?",
    a: "You can choose Automatic Confirmation, Owner Approval Required, or Hybrid Mode—where specific doctors, VIP rooms, or services require manual approval while routine slots confirm instantly.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)]">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-[var(--border)] bg-[var(--background)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <div className="max-w-3xl">
              <Badge variant="accent" className="mb-4">
                Multi-Business SaaS • English &amp; Hindi AI Receptionist
              </Badge>
              <h1 className="text-3xl font-semibold tracking-tight text-[var(--foreground)] sm:text-5xl leading-[1.12]">
                One central reception desk for AI conversations, phone bookings, and walk-ins.
              </h1>
              <p className="mt-5 text-base leading-relaxed text-[var(--muted-foreground)] sm:text-lg">
                Smart Reception gives clinics, hotels, salons, restaurants, and consultancies
                a dedicated public URL, downloadable QR code, bilingual AI receptionist, and a
                conflict-proof booking engine backed by PostgreSQL transactions.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/register">
                  <Button variant="accent" size="lg">
                    Register Your Business
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/how-it-works">
                  <Button variant="outline" size="lg">
                    See How It Works
                  </Button>
                </Link>
              </div>
            </div>

            {/* Product Dashboard Preview */}
            <div className="mt-14 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-5 shadow-xs">
              <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] overflow-hidden">
                <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3 bg-[var(--surface)]/70">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-[var(--accent)]" />
                    <span className="text-xs font-semibold text-[var(--foreground)]">
                      GreenLife Polyclinic — Operations Overview
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="success">Database Synced</Badge>
                    <Badge variant="secondary">smartreception.app/b/greenlife-clinic</Badge>
                  </div>
                </div>

                <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-3">
                  {/* Left: Unified Queue */}
                  <div className="lg:col-span-2 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                        Unified Booking Ledger (AI + Phone + Walk-In)
                      </span>
                      <span className="text-xs text-[var(--accent)] font-medium">
                        Atomic Lock Active
                      </span>
                    </div>
                    <div className="rounded-md border border-[var(--border)] divide-y divide-[var(--border)] text-xs">
                      {[
                        {
                          ref: "SR-8F29A1",
                          customer: "Aarav Mehta",
                          resource: "Dr. Sharma • 10:00 AM",
                          source: "AI (Hindi)",
                          status: "CONFIRMED",
                          badge: "success" as const,
                        },
                        {
                          ref: "SR-4C11D8",
                          customer: "Priya Nair",
                          resource: "Dr. Sharma • 10:30 AM",
                          source: "PHONE",
                          status: "CONFIRMED",
                          badge: "success" as const,
                        },
                        {
                          ref: "SR-9E04K2",
                          customer: "Rohan Kapoor",
                          resource: "Dental Checkup • 11:30 AM",
                          source: "WALK_IN",
                          status: "PENDING",
                          badge: "warning" as const,
                        },
                      ].map((row) => (
                        <div
                          key={row.ref}
                          className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                        >
                          <div>
                            <span className="font-mono font-medium text-[var(--foreground)]">
                              {row.ref}
                            </span>
                            <span className="mx-2 text-[var(--muted)]">•</span>
                            <span className="font-medium text-[var(--foreground)]">
                              {row.customer}
                            </span>
                            <p className="text-[11px] text-[var(--muted)] mt-0.5">
                              {row.resource}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">{row.source}</Badge>
                            <Badge variant={row.badge}>{row.status}</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right: Sample Bilingual Receptionist Interaction */}
                  <div className="rounded-md border border-[var(--border)] bg-[var(--surface)]/50 p-3.5 flex flex-col justify-between space-y-3">
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                      <span className="text-xs font-semibold text-[var(--foreground)]">
                        AI Receptionist (EN / HI)
                      </span>
                      <Badge variant="accent">Verified Tools</Badge>
                    </div>
                    <div className="space-y-2.5 text-xs">
                      <div className="rounded-md bg-[var(--background)] border border-[var(--border)] p-2.5 text-[var(--foreground)]">
                        <span className="block text-[10px] font-medium text-[var(--muted)] mb-0.5">
                          Customer
                        </span>
                        &ldquo;Kal Dr. Sharma 10 baje available hain?&rdquo;
                      </div>
                      <div className="rounded-md bg-[var(--accent-soft)] border border-blue-200 dark:border-blue-900 p-2.5 text-[var(--foreground)]">
                        <span className="block text-[10px] font-medium text-[var(--accent)] mb-0.5">
                          Receptionist • checked real-time slots
                        </span>
                        &ldquo;Ji, Dr. Sharma ke 10:00 AM aur 11:30 AM slots available hain. Booking ke liye aapka naam aur mobile number batayein.&rdquo;
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="border-b border-[var(--border)] bg-[var(--surface)]/50 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">
                From signup to live QR reception in 8 guided steps
              </h2>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                Save progress anytime during onboarding and launch when your schedule and pricing are ready.
              </p>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: "01",
                  title: "Select Business Type",
                  desc: "Choose clinic, hotel, salon, restaurant, coaching, consultancy, or custom operations.",
                },
                {
                  step: "02",
                  title: "Add Resources & Pricing",
                  desc: "Configure doctors, rooms, tables, staff, durations, working hours, and seasonal rates.",
                },
                {
                  step: "03",
                  title: "Configure AI & Approval",
                  desc: "Enable English & Hindi, customize instructions, and choose Auto, Approval, or Hybrid mode.",
                },
                {
                  step: "04",
                  title: "Share URL & QR Code",
                  desc: "Download your print-ready QR code and manage AI, phone, and walk-in bookings in one calendar.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-5"
                >
                  <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 text-sm font-semibold text-[var(--foreground)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Supported business categories */}
        <section className="border-b border-[var(--border)] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">
                Purpose-built availability strategies per industry
              </h2>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                Clinics don&apos;t schedule like hotels, and restaurants don&apos;t book like salons.
                Our unified engine adapts slot calculation and capacity checks to your business category.
              </p>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <div
                    key={cat.name}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-5"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-[var(--foreground)]">
                      {cat.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
                      {cat.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* AI Receptionist & Booking Management Features */}
        <section className="border-b border-[var(--border)] bg-[var(--surface)]/50 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 grid gap-10 lg:grid-cols-2">
            <div className="space-y-5">
              <Badge variant="secondary">AI Receptionist</Badge>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">
                Grounded answers in Hindi &amp; English—zero hallucinations
              </h2>
              <p className="text-sm text-[var(--muted-foreground)]">
                Powered by Gemini with automatic Groq fallback, your receptionist verifies every
                price, slot, and booking status directly against your PostgreSQL database.
              </p>
              <ul className="space-y-3 text-sm text-[var(--foreground)]">
                {[
                  { icon: Languages, text: "Natural Hindi, Hinglish, and English language detection" },
                  { icon: ShieldCheck, text: "Controlled tool-calling with explicit customer confirmation gate" },
                  { icon: Clock, text: "Temporary slot holds with automatic expiration" },
                  { icon: MessageSquare, text: "Self-service status check, rescheduling, and cancellation" },
                ].map((f) => {
                  const Icon = f.icon;
                  return (
                    <li key={f.text} className="flex items-start gap-2.5 text-xs sm:text-sm">
                      <Icon className="h-4 w-4 mt-0.5 text-[var(--accent)] shrink-0" />
                      <span>{f.text}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="space-y-5">
              <Badge variant="secondary">Unified Booking Engine</Badge>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">
                Built for concurrent front-desk and online traffic
              </h2>
              <p className="text-sm text-[var(--muted-foreground)]">
                Whether a receptionist logs a phone call in the dashboard or a customer confirms
                via QR chat at the exact same millisecond, database locks guarantee only one booking wins.
              </p>
              <ul className="space-y-3 text-sm text-[var(--foreground)]">
                {[
                  { icon: Lock, text: "PostgreSQL advisory transaction locks prevent race conditions" },
                  { icon: CalendarCheck, text: "Day, Week, and Month interactive operational calendar" },
                  { icon: QrCode, text: "Instant PNG & SVG QR code download for reception desks" },
                  { icon: Globe, text: "Multi-tenant Row Level Security (RLS) & full audit trail" },
                ].map((f) => {
                  const Icon = f.icon;
                  return (
                    <li key={f.text} className="flex items-start gap-2.5 text-xs sm:text-sm">
                      <Icon className="h-4 w-4 mt-0.5 text-[var(--accent)] shrink-0" />
                      <span>{f.text}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section className="border-b border-[var(--border)] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">
                Transparent SaaS plans for every business scale
              </h2>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                Start with a 14-day free trial. Upgrade or adjust plans anytime from your dashboard.
              </p>
            </div>
            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {PRICING_PLANS.map((plan) => (
                <div
                  key={plan.name}
                  className={`rounded-lg border p-6 flex flex-col justify-between ${
                    plan.highlighted
                      ? "border-[var(--accent)] bg-[var(--surface-elevated)] ring-1 ring-[var(--accent)]"
                      : "border-[var(--border)] bg-[var(--surface-elevated)]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-[var(--foreground)]">
                        {plan.name}
                      </h3>
                      {plan.highlighted && <Badge variant="accent">Recommended</Badge>}
                    </div>
                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-3xl font-semibold tabular-nums text-[var(--foreground)]">
                        {plan.price}
                      </span>
                      <span className="text-xs text-[var(--muted)]">{plan.period}</span>
                    </div>
                    <p className="mt-2 text-xs text-[var(--muted)]">{plan.desc}</p>
                    <ul className="mt-6 space-y-2.5 border-t border-[var(--border)] pt-5">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2 text-xs text-[var(--foreground)]">
                          <Check className="h-3.5 w-3.5 mt-0.5 text-[var(--success)] shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link href="/register" className="mt-6 block">
                    <Button
                      variant={plan.highlighted ? "accent" : "outline"}
                      className="w-full"
                    >
                      {plan.cta}
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQs */}
        <section className="py-16 bg-[var(--surface)]/40">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">
              Frequently Asked Questions
            </h2>
            <div className="mt-8 divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--background)]">
              {FAQS.map((faq) => (
                <div key={faq.q} className="p-5">
                  <h3 className="text-sm font-semibold text-[var(--foreground)]">{faq.q}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
