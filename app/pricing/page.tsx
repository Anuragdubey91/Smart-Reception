import Link from "next/link";
import { Check } from "lucide-react";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const PLANS = [
  {
    name: "Starter",
    price: "₹1,499",
    period: "/month",
    limit: "500 AI conversations / month",
    features: [
      "1 Business profile & public URL",
      "Downloadable PNG & SVG QR codes",
      "Hindi & English AI receptionist",
      "Manual phone & walk-in booking desk",
      "Day / Week / Month calendar",
    ],
  },
  {
    name: "Growth",
    price: "₹3,499",
    period: "/month",
    limit: "2,500 AI conversations / month",
    featured: true,
    features: [
      "Up to 15 doctors, rooms, tables, or staff",
      "Hybrid & Owner Approval confirmation rules",
      "Up to 10 role-based team members",
      "Email notifications & audit logs",
      "Seasonal pricing & emergency closure controls",
    ],
  },
  {
    name: "Pro",
    price: "₹7,999",
    period: "/month",
    limit: "10,000 AI conversations / month",
    features: [
      "Unlimited resources, services & FAQs",
      "Gemini + Groq automatic failover",
      "External booking & WhatsApp webhooks",
      "Unlimited team seats",
      "Priority onboarding & analytics",
    ],
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    limit: "100,000+ AI conversations / month",
    features: [
      "Multi-branch deployment support",
      "Dedicated SLA & custom integrations",
      "Custom WhatsApp Cloud API setup",
      "Security review & compliance export",
    ],
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)]">
      <PublicNavbar />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--foreground)]">
            Pricing Plans
          </h1>
          <p className="mt-3 text-sm text-[var(--muted-foreground)]">
            Every account starts with a 14-day trial. Upgrade or switch tiers directly from your dashboard settings.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((p) => (
            <div
              key={p.name}
              className={`rounded-lg border p-5 flex flex-col justify-between ${
                p.featured
                  ? "border-[var(--accent)] ring-1 ring-[var(--accent)] bg-[var(--surface-elevated)]"
                  : "border-[var(--border)] bg-[var(--surface-elevated)]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold">{p.name}</h2>
                  {p.featured && <Badge variant="accent">Popular</Badge>}
                </div>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-2xl font-semibold tabular-nums">{p.price}</span>
                  <span className="text-xs text-[var(--muted)]">{p.period}</span>
                </div>
                <p className="mt-1 text-xs font-medium text-[var(--accent)]">{p.limit}</p>
                <ul className="mt-5 space-y-2 border-t border-[var(--border)] pt-4">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-[var(--foreground)]">
                      <Check className="h-3.5 w-3.5 mt-0.5 text-[var(--success)] shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href={p.name === "Enterprise" ? "/contact" : "/register"} className="mt-6 block">
                <Button variant={p.featured ? "accent" : "outline"} className="w-full" size="sm">
                  {p.name === "Enterprise" ? "Contact Sales" : "Start Trial"}
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
