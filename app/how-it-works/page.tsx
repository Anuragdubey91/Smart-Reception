import Link from "next/link";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Button } from "@/components/ui/button";

const STEPS = [
  {
    n: "01",
    title: "Owner Registration & 8-Step Onboarding",
    detail:
      "Register with your name, email, phone, and password. Walk through the resumable onboarding wizard to pick your business category, hours, services, pricing, doctors/rooms/tables, AI language settings, and confirmation mode.",
  },
  {
    n: "02",
    title: "Instant Public URL & QR Code Generation",
    detail:
      "Your business gets a dedicated reception portal (e.g., /b/your-clinic) and a downloadable PNG/SVG QR code for reception desks, waiting areas, tables, or brochures.",
  },
  {
    n: "03",
    title: "Customers Chat in Hindi or English",
    detail:
      "Customers scan the QR code or open your link—no customer login required. They ask about timings, prices, or availability in Hindi or English. The AI calls verified backend tools and places a temporary hold while asking for confirmation.",
  },
  {
    n: "04",
    title: "Unified Synchronization With Offline Desk",
    detail:
      "When your staff records a phone call or walk-in booking inside the dashboard, availability updates immediately across AI and web. Simultaneous booking attempts on the same slot are serialized by PostgreSQL advisory locks.",
  },
  {
    n: "05",
    title: "Self-Service Booking Status, Reschedule & Cancel",
    detail:
      "Customers receive a unique booking reference (e.g., SR-4A91BC) and can verify with their phone number to check status, reschedule to another open slot, or cancel directly.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)]">
      <PublicNavbar />
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-16 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--foreground)]">
          How Smart Reception Works
        </h1>
        <p className="mt-3 text-sm text-[var(--muted-foreground)]">
          A single, conflict-free operational loop connecting walk-in desks, phone calls, and AI reception.
        </p>

        <div className="mt-10 space-y-5">
          {STEPS.map((s) => (
            <div
              key={s.n}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-6 flex gap-5"
            >
              <div className="font-mono text-sm font-semibold text-[var(--accent)] shrink-0">
                {s.n}
              </div>
              <div>
                <h2 className="text-base font-semibold text-[var(--foreground)]">{s.title}</h2>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[var(--muted-foreground)]">
                  {s.detail}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 flex gap-3">
          <Link href="/register">
            <Button variant="accent">Register Your Business</Button>
          </Link>
          <Link href="/pricing">
            <Button variant="outline">View Pricing</Button>
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
