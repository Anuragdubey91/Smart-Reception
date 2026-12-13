import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Building2, Clock, Mail, MapPin, Phone } from "lucide-react";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isServiceRoleConfigured } from "@/lib/supabase/config";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { PublicBusinessTabs } from "@/components/business/public-business-tabs";
import { formatCurrency, formatTime12h } from "@/lib/utils";
import type { BusinessCategory, ResourceItem, ServiceItem } from "@/types/domain";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

async function PublicBusinessContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  if (!isServiceRoleConfigured()) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <Alert variant="warning">
          Supabase is not configured yet. Configure environment variables to view live business pages.
        </Alert>
      </div>
    );
  }

  const db = createAdminSupabaseClient();
  const { data: biz } = await db
    .from("businesses")
    .select("*")
    .eq("slug", slug)
    .single();

  if (!biz || biz.status !== "ACTIVE") {
    notFound();
  }

  const [settingsRes, hoursRes, servicesRes, resourcesRes, faqsRes] = await Promise.all([
    db.from("business_settings").select("*").eq("business_id", biz.id).single(),
    db.from("business_hours").select("*").eq("business_id", biz.id).order("day_of_week"),
    db.from("services").select("*").eq("business_id", biz.id).eq("is_active", true).order("sort_order"),
    db.from("resources").select("*").eq("business_id", biz.id).eq("is_active", true),
    db.from("business_faqs").select("*").eq("business_id", biz.id).eq("is_active", true).order("sort_order"),
  ]);

  const settings = settingsRes.data;
  const hours = hoursRes.data ?? [];
  const services = (servicesRes.data ?? []) as ServiceItem[];
  const resources = (resourcesRes.data ?? []) as ResourceItem[];
  const faqs = faqsRes.data ?? [];

  return (
    <div className="min-h-screen bg-[var(--surface)]">
      {/* Header */}
      <header className="border-b border-[var(--border)] bg-[var(--background)]">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {biz.logo_url ? (
              <img
                src={biz.logo_url}
                alt={biz.name}
                className="h-12 w-12 rounded-lg border border-[var(--border)] object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)]">
                <Building2 className="h-5 w-5" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-[var(--foreground)]">
                  {biz.name}
                </h1>
                <Badge variant="accent">{biz.category}</Badge>
              </div>
              {biz.description && (
                <p className="mt-1 text-xs text-[var(--muted-foreground)] max-w-2xl">
                  {biz.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-[var(--muted-foreground)]">
            {biz.phone && (
              <span className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" /> {biz.phone}
              </span>
            )}
            {biz.email && (
              <span className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" /> {biz.email}
              </span>
            )}
            {(biz.address || biz.city) && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> {[biz.address, biz.city].filter(Boolean).join(", ")}
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        {settings?.emergency_closed && (
          <Alert variant="danger">
            <strong>Notice:</strong>{" "}
            {settings.emergency_closure_reason ||
              "This business is currently closed for emergency reasons and is not accepting new bookings."}
          </Alert>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left/Main: AI Receptionist + Direct Booking + Manage Booking */}
          <div className="lg:col-span-2">
            <PublicBusinessTabs
              slug={biz.slug}
              category={biz.category as BusinessCategory}
              resources={resources}
              services={services}
              personaName={settings?.ai_persona_name || "Aria"}
              welcomeEn={
                settings?.ai_welcome_en ||
                "Hello! How can I assist you with services or bookings today?"
              }
              welcomeHi={
                settings?.ai_welcome_hi ||
                "Namaste! Aaj main aapki booking ya jaankari mein kaise madad kar sakti hoon?"
              }
              supportedLanguages={settings?.supported_languages || ["en", "hi"]}
              aiEnabled={settings?.ai_enabled ?? true}
            />
          </div>

          {/* Right Sidebar: Verified Services, Hours, FAQs */}
          <div className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle>Services &amp; Rates</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {services.length === 0 ? (
                  <p className="text-xs text-[var(--muted)]">Contact reception for service rates.</p>
                ) : (
                  services.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-start justify-between gap-2 border-b border-[var(--border)] pb-2 last:border-0 last:pb-0 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[var(--foreground)]">{s.name}</p>
                        <p className="text-[11px] text-[var(--muted)]">{s.duration_minutes} mins</p>
                      </div>
                      <span className="font-semibold tabular-nums">
                        {formatCurrency(Number(s.price_amount), s.currency)}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center gap-2">
                <Clock className="h-4 w-4 text-[var(--accent)]" />
                <CardTitle>Working Hours</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-xs">
                {hours.map((h) => (
                  <div key={h.id} className="flex justify-between">
                    <span className="font-medium">{DAYS[h.day_of_week]}</span>
                    <span className="tabular-nums text-[var(--muted-foreground)]">
                      {h.is_closed
                        ? "Closed"
                        : `${formatTime12h(h.open_time.slice(0, 5))} – ${formatTime12h(
                            h.close_time.slice(0, 5)
                          )}`}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>

            {faqs.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>FAQs</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  {faqs.map((f) => (
                    <div key={f.id}>
                      <p className="font-semibold text-[var(--foreground)]">{f.question}</p>
                      <p className="mt-0.5 text-[var(--muted-foreground)]">{f.answer}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function PublicBusinessPage(props: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-xs text-[var(--muted)]">
          Loading business reception...
        </div>
      }
    >
      <PublicBusinessContent params={props.params} />
    </Suspense>
  );
}
