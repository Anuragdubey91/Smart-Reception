import Link from "next/link";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Button } from "@/components/ui/button";
import {
  Bot,
  Calendar,
  Database,
  Globe,
  Languages,
  Lock,
  QrCode,
  Shield,
  Sliders,
} from "lucide-react";

const FEATURE_GROUPS = [
  {
    icon: Languages,
    title: "Bilingual AI Receptionist (English & Hindi)",
    desc: "Detects Devanagari Hindi, Hinglish, and English automatically. Answers FAQs, shares verified prices, checks real-time slots, places temporary holds, and confirms only after explicit customer confirmation.",
  },
  {
    icon: Database,
    title: "Unified Central Booking Database",
    desc: "AI bookings, phone entries, walk-ins, website reservations, WhatsApp, and external webhooks all write to one PostgreSQL ledger with advisory locks preventing double bookings.",
  },
  {
    icon: Sliders,
    title: "Category-Specific Availability Strategies",
    desc: "Clinics use doctor durations and emergency closures; Hotels use check-in/out date ranges, room inventory, and seasonal pricing; Salons support multi-service durations; Restaurants enforce table capacity.",
  },
  {
    icon: Shield,
    title: "Hybrid Confirmation Modes",
    desc: "Choose Automatic Confirmation, Owner Approval Required, or Hybrid configuration where individual doctors, rooms, or high-value services require manual approval.",
  },
  {
    icon: Calendar,
    title: "Interactive Day, Week & Month Calendar",
    desc: "Filter by resource or staff member, inspect booking details in a drawer, create manual walk-in/phone bookings, reschedule, or cancel with automatic audit logging.",
  },
  {
    icon: QrCode,
    title: "Public Business Page & Printable QR Codes",
    desc: "Every business receives a clean public URL (/b/your-slug) and downloadable high-resolution PNG & SVG QR codes for front desks, menus, clinic counters, and hotel lobbies.",
  },
  {
    icon: Bot,
    title: "Gemini Primary + Groq Failover",
    desc: "Configurable AI provider per business with automatic failover and strict backend tool-calling—zero raw SQL exposure and full protection against prompt injection.",
  },
  {
    icon: Lock,
    title: "Row-Level Multi-Tenant Security",
    desc: "Strict Supabase Row Level Security isolates every business tenant. Public visitors never see private customer lists or other tenants' bookings.",
  },
  {
    icon: Globe,
    title: "Email & WhatsApp-Ready Notifications",
    desc: "Real-time in-app notifications plus Email delivery tracking and WhatsApp Cloud API integration hooks that never fabricate delivery status.",
  },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)]">
      <PublicNavbar />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--foreground)]">
            Platform Features
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
            Designed like a modern enterprise CRM and booking engine—built from the ground up
            for reliability, multi-channel synchronization, and bilingual customer service.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURE_GROUPS.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-6"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
                  <Icon className="h-4 w-4" />
                </div>
                <h2 className="mt-4 text-sm font-semibold text-[var(--foreground)]">{f.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">{f.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-14 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              Ready to launch your virtual receptionist?
            </h3>
            <p className="text-xs text-[var(--muted)] mt-1">
              Set up your services, resources, and QR code in under 10 minutes.
            </p>
          </div>
          <Link href="/register">
            <Button variant="accent">Get Started</Button>
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
