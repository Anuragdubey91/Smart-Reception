"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Download,
  Plus,
  Trash2,
  Building2,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { slugify } from "@/lib/utils";
import type { BusinessCategory, BookingMode, ResourceType } from "@/types/domain";

const STEPS = [
  "Business Type",
  "Business Info",
  "Services & Resources",
  "Pricing",
  "Staff & Availability",
  "AI Receptionist",
  "Confirmation Mode",
  "Link & QR Code",
];

const CATEGORIES: { value: BusinessCategory; label: string; resourceLabel: string; defaultResourceType: ResourceType }[] = [
  { value: "CLINIC", label: "Clinic / Hospital", resourceLabel: "Doctors", defaultResourceType: "DOCTOR" },
  { value: "HOTEL", label: "Hotel / Resort", resourceLabel: "Rooms", defaultResourceType: "ROOM" },
  { value: "SALON", label: "Salon / Spa", resourceLabel: "Stylists / Stations", defaultResourceType: "STAFF_STATION" },
  { value: "RESTAURANT", label: "Restaurant / Cafe", resourceLabel: "Tables", defaultResourceType: "TABLE" },
  { value: "COACHING", label: "Coaching Centre", resourceLabel: "Counselors / Batches", defaultResourceType: "CONSULTANT" },
  { value: "CONSULTANCY", label: "Consultancy", resourceLabel: "Consultants", defaultResourceType: "CONSULTANT" },
  { value: "OTHER", label: "Other Appointment Business", resourceLabel: "Resources", defaultResourceType: "GENERIC" },
];

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

interface ServiceDraft {
  id?: string;
  name: string;
  description: string;
  duration_minutes: number;
  price_amount: number;
  booking_mode_override: "AUTO_CONFIRM" | "OWNER_APPROVAL" | null;
}

interface ResourceDraft {
  id?: string;
  name: string;
  resource_type: ResourceType;
  capacity: number;
  quantity: number;
  base_price_override: number | null;
  specialization: string;
  createStaff: boolean;
}

export function OnboardingWizard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [step, setStep] = useState(1);
  const [category, setCategory] = useState<BusinessCategory>("CLINIC");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateVal, setStateVal] = useState("");
  const [logoUrl, setLogoUrl] = useState("");

  const [hours, setHours] = useState(
    DAYS.map((_, idx) => ({
      day_of_week: idx,
      is_closed: idx === 0,
      open_time: "09:00",
      close_time: "18:00",
    }))
  );

  const [services, setServices] = useState<ServiceDraft[]>([
    {
      name: "General Consultation",
      description: "",
      duration_minutes: 30,
      price_amount: 500,
      booking_mode_override: null,
    },
  ]);

  const [resources, setResources] = useState<ResourceDraft[]>([
    {
      name: "Dr. Sharma",
      resource_type: "DOCTOR",
      capacity: 1,
      quantity: 1,
      base_price_override: null,
      specialization: "General Physician",
      createStaff: true,
    },
  ]);

  const [aiPersonaName, setAiPersonaName] = useState("Aria");
  const [aiProvider, setAiProvider] = useState<"GEMINI" | "GROQ">("GEMINI");
  const [supportHindi, setSupportHindi] = useState(true);
  const [supportEnglish, setSupportEnglish] = useState(true);
  const [aiWelcomeEn, setAiWelcomeEn] = useState(
    "Hello! Welcome to our reception. How can I help you with services, pricing, or bookings today?"
  );
  const [aiWelcomeHi, setAiWelcomeHi] = useState(
    "Namaste! Hamare reception mein aapka swagat hai. Aaj main aapki booking ya jaankari mein kaise madad kar sakti hoon?"
  );
  const [aiInstructions, setAiInstructions] = useState("");
  const [bookingMode, setBookingMode] = useState<BookingMode>("AUTO_CONFIRM");

  const [publicUrl, setPublicUrl] = useState<string | null>(null);
  const [qrPng, setQrPng] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/onboarding");
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        const data = await res.json();
        if (data.business) {
          const b = data.business;
          setCategory(b.category);
          setName(b.name || "");
          setSlug(b.slug || "");
          setDescription(b.description || "");
          setPhone(b.phone || "");
          setEmail(b.email || "");
          setAddress(b.address || "");
          setCity(b.city || "");
          setStateVal(b.state || "");
          setLogoUrl(b.logo_url || "");
          setStep(Math.min(8, Math.max(1, b.onboarding_step || 1)));
          if (Array.isArray(data.hours) && data.hours.length === 7) {
            setHours(
              data.hours.map((h: { day_of_week: number; is_closed: boolean; open_time: string; close_time: string }) => ({
                day_of_week: h.day_of_week,
                is_closed: h.is_closed,
                open_time: h.open_time.slice(0, 5),
                close_time: h.close_time.slice(0, 5),
              }))
            );
          }
          if (Array.isArray(data.services) && data.services.length > 0) {
            setServices(
              data.services.map((s: ServiceDraft) => ({
                id: s.id,
                name: s.name,
                description: s.description || "",
                duration_minutes: s.duration_minutes,
                price_amount: Number(s.price_amount),
                booking_mode_override: s.booking_mode_override || null,
              }))
            );
          }
          if (Array.isArray(data.resources) && data.resources.length > 0) {
            setResources(
              data.resources.map((r: ResourceDraft) => ({
                id: r.id,
                name: r.name,
                resource_type: r.resource_type,
                capacity: r.capacity,
                quantity: r.quantity,
                base_price_override: r.base_price_override,
                specialization: "",
                createStaff: false,
              }))
            );
          }
          if (data.settings) {
            setBookingMode(data.settings.default_booking_mode);
            setAiPersonaName(data.settings.ai_persona_name || "Aria");
            setAiProvider(data.settings.ai_provider || "GEMINI");
            setSupportEnglish((data.settings.supported_languages || []).includes("en"));
            setSupportHindi((data.settings.supported_languages || []).includes("hi"));
            setAiWelcomeEn(data.settings.ai_welcome_en || "");
            setAiWelcomeHi(data.settings.ai_welcome_hi || "");
            setAiInstructions(data.settings.ai_custom_instructions || "");
          }
        }
      } catch {
        setError("Unable to load onboarding state.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  const catMeta = CATEGORIES.find((c) => c.value === category)!;

  async function persistStep(nextStep: number, complete = false) {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const langs: string[] = [];
      if (supportEnglish) langs.push("en");
      if (supportHindi) langs.push("hi");
      if (langs.length === 0) langs.push("en");

      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: nextStep,
          complete,
          category,
          name: name || "My Business",
          slug: slug || slugify(name || "my-business"),
          description,
          phone,
          email,
          address,
          city,
          state: stateVal,
          logo_url: logoUrl,
          hours,
          services,
          resources,
          settings: {
            default_booking_mode: bookingMode,
            supported_languages: langs,
            ai_persona_name: aiPersonaName,
            ai_provider: aiProvider,
            ai_welcome_en: aiWelcomeEn,
            ai_welcome_hi: aiWelcomeHi,
            ai_custom_instructions: aiInstructions,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save progress.");
        return false;
      }
      if (data.publicUrl) setPublicUrl(data.publicUrl);
      if (data.qr?.pngDataUrl) setQrPng(data.qr.pngDataUrl);
      if (data.business?.slug) setSlug(data.business.slug);
      setStep(nextStep);
      setNotice("Progress saved.");
      return true;
    } catch {
      setError("Network error while saving.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  function applyCategoryDefaults(nextCat: BusinessCategory) {
    setCategory(nextCat);
    const meta = CATEGORIES.find((c) => c.value === nextCat)!;
    if (nextCat === "HOTEL") {
      setServices([
        { name: "Deluxe Room (Per Night)", description: "Standard double occupancy", duration_minutes: 1440, price_amount: 3500, booking_mode_override: null },
      ]);
      setResources([
        { name: "Deluxe Room 101", resource_type: "ROOM", capacity: 2, quantity: 3, base_price_override: 3500, specialization: "", createStaff: false },
      ]);
    } else if (nextCat === "RESTAURANT") {
      setServices([
        { name: "Table Reservation", description: "90-minute dining reservation", duration_minutes: 90, price_amount: 0, booking_mode_override: null },
      ]);
      setResources([
        { name: "Table T1 (4-Seater)", resource_type: "TABLE", capacity: 4, quantity: 1, base_price_override: null, specialization: "", createStaff: false },
      ]);
    } else if (nextCat === "SALON") {
      setServices([
        { name: "Haircut & Styling", description: "", duration_minutes: 45, price_amount: 600, booking_mode_override: null },
        { name: "Facial & Cleanup", description: "", duration_minutes: 60, price_amount: 1200, booking_mode_override: null },
      ]);
      setResources([
        { name: "Riya (Senior Stylist)", resource_type: meta.defaultResourceType, capacity: 1, quantity: 1, base_price_override: null, specialization: "Hair & Skin", createStaff: true },
      ]);
    } else {
      setResources((prev) =>
        prev.map((r) => ({ ...r, resource_type: meta.defaultResourceType }))
      );
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl py-16 px-4 text-sm text-[var(--muted)]">
        Loading onboarding wizard...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--primary)] text-[var(--primary-foreground)]">
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[var(--foreground)]">
              Business Setup Wizard
            </h1>
            <p className="text-xs text-[var(--muted)]">
              Step {step} of {STEPS.length}: {STEPS[step - 1]}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={saving}
          onClick={async () => {
            const ok = await persistStep(step, false);
            if (ok) router.push("/dashboard");
          }}
        >
          Save &amp; Continue Later
        </Button>
      </div>

      {/* Progress Bar */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
        {STEPS.map((label, idx) => {
          const sNum = idx + 1;
          const active = sNum === step;
          const done = sNum < step;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setStep(sNum)}
              className={`rounded-md border px-2 py-1.5 text-left text-[11px] transition-colors cursor-pointer ${
                active
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-medium"
                  : done
                  ? "border-emerald-200 bg-[var(--success-soft)] text-[var(--success)]"
                  : "border-[var(--border)] bg-[var(--background)] text-[var(--muted)]"
              }`}
            >
              <span className="block font-mono text-[10px]">0{sNum}</span>
              <span className="truncate block">{label}</span>
            </button>
          );
        })}
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {notice && !error && <Alert variant="info">{notice}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>{STEPS[step - 1]}</CardTitle>
          <CardDescription>
            {step === 1 && "Select the category that matches how your customers book."}
            {step === 2 && "Add your public business details and weekly operating hours."}
            {step === 3 && `Define your services and ${catMeta.resourceLabel.toLowerCase()}.`}
            {step === 4 && "Verify authoritative prices and booking durations."}
            {step === 5 && "Configure resource capacity, inventory quantity, and staff records."}
            {step === 6 && "Customize your English & Hindi AI receptionist."}
            {step === 7 && "Decide whether bookings confirm automatically or wait for approval."}
            {step === 8 && "Activate your public reception URL and download your QR code."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {step === 1 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => applyCategoryDefaults(c.value)}
                  className={`rounded-lg border p-4 text-left transition-all cursor-pointer ${
                    category === c.value
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]/50 ring-1 ring-[var(--accent)]"
                      : "border-[var(--border)] hover:bg-[var(--surface)]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[var(--foreground)]">
                      {c.label}
                    </span>
                    {category === c.value && <Check className="h-4 w-4 text-[var(--accent)]" />}
                  </div>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Manages {c.resourceLabel} &amp; tailored availability rules
                  </p>
                </button>
              ))}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Business Name *</Label>
                  <Input
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!slug || slug === slugify(name)) {
                        setSlug(slugify(e.target.value));
                      }
                    }}
                    placeholder="GreenLife Polyclinic"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Public URL Slug *</Label>
                  <Input
                    value={slug}
                    onChange={(e) => setSlug(slugify(e.target.value))}
                    placeholder="greenlife-polyclinic"
                  />
                  <p className="text-[11px] text-[var(--muted)]">
                    URL: /b/{slug || "your-business"}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your clinic, hotel, salon, or services..."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Contact Phone</Label>
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
                </div>
                <div className="space-y-1.5">
                  <Label>Contact Email</Label>
                  <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="desk@business.in" />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Street Address</Label>
                  <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="42 MG Road" />
                </div>
                <div className="space-y-1.5">
                  <Label>City</Label>
                  <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Bengaluru" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Logo Image URL (optional)</Label>
                <Input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://..." />
              </div>

              <div className="pt-2 border-t border-[var(--border)]">
                <Label className="block mb-3">Working Hours</Label>
                <div className="space-y-2">
                  {hours.map((h, i) => (
                    <div key={h.day_of_week} className="flex flex-wrap items-center gap-3 text-xs">
                      <span className="w-24 font-medium">{DAYS[h.day_of_week]}</span>
                      <Switch
                        checked={!h.is_closed}
                        onCheckedChange={(open) => {
                          const next = [...hours];
                          next[i] = { ...h, is_closed: !open };
                          setHours(next);
                        }}
                      />
                      <span className="w-12 text-[var(--muted)]">{h.is_closed ? "Closed" : "Open"}</span>
                      {!h.is_closed && (
                        <>
                          <Input
                            type="time"
                            className="w-32 h-8 text-xs"
                            value={h.open_time}
                            onChange={(e) => {
                              const next = [...hours];
                              next[i] = { ...h, open_time: e.target.value };
                              setHours(next);
                            }}
                          />
                          <span>to</span>
                          <Input
                            type="time"
                            className="w-32 h-8 text-xs"
                            value={h.close_time}
                            onChange={(e) => {
                              const next = [...hours];
                              next[i] = { ...h, close_time: e.target.value };
                              setHours(next);
                            }}
                          />
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold">Services Offered</h4>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setServices([
                        ...services,
                        { name: "", description: "", duration_minutes: 30, price_amount: 500, booking_mode_override: null },
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Service
                  </Button>
                </div>
                <div className="space-y-3">
                  {services.map((svc, idx) => (
                    <div key={idx} className="grid gap-2 sm:grid-cols-12 items-end rounded-md border border-[var(--border)] p-3">
                      <div className="sm:col-span-5 space-y-1">
                        <Label>Service Name</Label>
                        <Input
                          value={svc.name}
                          onChange={(e) => {
                            const next = [...services];
                            next[idx] = { ...svc, name: e.target.value };
                            setServices(next);
                          }}
                          placeholder="Consultation / Haircut / Room"
                        />
                      </div>
                      <div className="sm:col-span-6 space-y-1">
                        <Label>Description</Label>
                        <Input
                          value={svc.description}
                          onChange={(e) => {
                            const next = [...services];
                            next[idx] = { ...svc, description: e.target.value };
                            setServices(next);
                          }}
                          placeholder="Short description"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setServices(services.filter((_, i) => i !== idx))}
                          disabled={services.length <= 1}
                        >
                          <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-[var(--border)] pt-5">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold">{catMeta.resourceLabel}</h4>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setResources([
                        ...resources,
                        {
                          name: "",
                          resource_type: catMeta.defaultResourceType,
                          capacity: 1,
                          quantity: 1,
                          base_price_override: null,
                          specialization: "",
                          createStaff: catMeta.defaultResourceType !== "ROOM" && catMeta.defaultResourceType !== "TABLE",
                        },
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add {catMeta.defaultResourceType}
                  </Button>
                </div>
                <div className="space-y-3">
                  {resources.map((r, idx) => (
                    <div key={idx} className="grid gap-2 sm:grid-cols-12 items-end rounded-md border border-[var(--border)] p-3">
                      <div className="sm:col-span-6 space-y-1">
                        <Label>Name</Label>
                        <Input
                          value={r.name}
                          onChange={(e) => {
                            const next = [...resources];
                            next[idx] = { ...r, name: e.target.value };
                            setResources(next);
                          }}
                          placeholder="e.g., Dr. Verma / Room 202 / Table T4"
                        />
                      </div>
                      <div className="sm:col-span-5 space-y-1">
                        <Label>Type</Label>
                        <Select
                          value={r.resource_type}
                          onChange={(e) => {
                            const next = [...resources];
                            next[idx] = { ...r, resource_type: e.target.value as ResourceType };
                            setResources(next);
                          }}
                        >
                          <option value="DOCTOR">DOCTOR</option>
                          <option value="ROOM">ROOM</option>
                          <option value="TABLE">TABLE</option>
                          <option value="STAFF_STATION">STAFF_STATION</option>
                          <option value="CONSULTANT">CONSULTANT</option>
                          <option value="GENERIC">GENERIC</option>
                        </Select>
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setResources(resources.filter((_, i) => i !== idx))}
                          disabled={resources.length <= 1}
                        >
                          <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              {services.map((svc, idx) => (
                <div key={idx} className="grid gap-3 sm:grid-cols-3 items-end rounded-md border border-[var(--border)] p-3">
                  <div>
                    <Label>Service</Label>
                    <p className="mt-1.5 text-sm font-medium">{svc.name || "Untitled"}</p>
                  </div>
                  <div className="space-y-1">
                    <Label>Duration (minutes)</Label>
                    <Input
                      type="number"
                      min={5}
                      value={svc.duration_minutes}
                      onChange={(e) => {
                        const next = [...services];
                        next[idx] = { ...svc, duration_minutes: Number(e.target.value) };
                        setServices(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Price (INR)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={svc.price_amount}
                      onChange={(e) => {
                        const next = [...services];
                        next[idx] = { ...svc, price_amount: Number(e.target.value) };
                        setServices(next);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-3">
              {resources.map((r, idx) => (
                <div key={idx} className="grid gap-3 sm:grid-cols-4 items-end rounded-md border border-[var(--border)] p-3">
                  <div>
                    <Label>Resource</Label>
                    <p className="mt-1.5 text-sm font-medium">{r.name || "Unnamed"}</p>
                    <Badge variant="secondary" className="mt-1">{r.resource_type}</Badge>
                  </div>
                  <div className="space-y-1">
                    <Label>Capacity (Guests / Patients)</Label>
                    <Input
                      type="number"
                      min={1}
                      value={r.capacity}
                      onChange={(e) => {
                        const next = [...resources];
                        next[idx] = { ...r, capacity: Number(e.target.value) };
                        setResources(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Inventory Quantity</Label>
                    <Input
                      type="number"
                      min={1}
                      value={r.quantity}
                      onChange={(e) => {
                        const next = [...resources];
                        next[idx] = { ...r, quantity: Number(e.target.value) };
                        setResources(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Price Override (optional)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={r.base_price_override ?? ""}
                      onChange={(e) => {
                        const next = [...resources];
                        next[idx] = {
                          ...r,
                          base_price_override: e.target.value === "" ? null : Number(e.target.value),
                        };
                        setResources(next);
                      }}
                      placeholder="Use service price"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Receptionist Persona Name</Label>
                  <Input value={aiPersonaName} onChange={(e) => setAiPersonaName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Primary AI Provider (with automatic failover)</Label>
                  <Select
                    value={aiProvider}
                    onChange={(e) => setAiProvider(e.target.value as "GEMINI" | "GROQ")}
                  >
                    <option value="GEMINI">Gemini API (Primary) + Groq Fallback</option>
                    <option value="GROQ">Groq API (Primary) + Gemini Fallback</option>
                  </Select>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-2">
                <label className="flex items-center gap-2 text-xs font-medium">
                  <Switch checked={supportEnglish} onCheckedChange={setSupportEnglish} />
                  Support English
                </label>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <Switch checked={supportHindi} onCheckedChange={setSupportHindi} />
                  Support Hindi / Hinglish
                </label>
              </div>

              <div className="space-y-1.5">
                <Label>English Welcome Greeting</Label>
                <Textarea rows={2} value={aiWelcomeEn} onChange={(e) => setAiWelcomeEn(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Hindi Welcome Greeting</Label>
                <Textarea rows={2} value={aiWelcomeHi} onChange={(e) => setAiWelcomeHi(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Custom Reception Policies / Notes (optional)</Label>
                <Textarea
                  rows={3}
                  value={aiInstructions}
                  onChange={(e) => setAiInstructions(e.target.value)}
                  placeholder="e.g., Arrive 10 minutes early; ID proof required at hotel check-in."
                />
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-4">
              {(
                [
                  {
                    value: "AUTO_CONFIRM" as const,
                    title: "Automatic Confirmation",
                    desc: "Available slots are confirmed immediately when customers confirm with the AI or public form.",
                  },
                  {
                    value: "OWNER_APPROVAL" as const,
                    title: "Owner Approval Required",
                    desc: "All customer booking requests enter PENDING state until approved by you or your reception desk.",
                  },
                  {
                    value: "HYBRID" as const,
                    title: "Hybrid Configuration",
                    desc: "Confirm routine services automatically while overriding specific high-priority services/resources to require owner approval.",
                  },
                ]
              ).map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setBookingMode(m.value)}
                  className={`w-full rounded-lg border p-4 text-left cursor-pointer ${
                    bookingMode === m.value
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]/50 ring-1 ring-[var(--accent)]"
                      : "border-[var(--border)] hover:bg-[var(--surface)]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{m.title}</span>
                    {bookingMode === m.value && <Check className="h-4 w-4 text-[var(--accent)]" />}
                  </div>
                  <p className="mt-1 text-xs text-[var(--muted)]">{m.desc}</p>
                </button>
              ))}
            </div>
          )}

          {step === 8 && (
            <div className="space-y-5">
              <Alert variant="success">
                Click &ldquo;Launch Business &amp; Open Dashboard&rdquo; below to publish your public
                reception URL and activate your QR code.
              </Alert>

              {publicUrl && (
                <div className="grid gap-6 sm:grid-cols-2 items-center rounded-lg border border-[var(--border)] p-5 bg-[var(--surface)]/50">
                  <div className="space-y-3">
                    <Label>Your Public Reception URL</Label>
                    <div className="flex items-center gap-2">
                      <Input readOnly value={publicUrl} className="font-mono text-xs" />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => {
                          navigator.clipboard.writeText(publicUrl);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }}
                      >
                        {copied ? <Check className="h-4 w-4 text-[var(--success)]" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                    {qrPng && (
                      <a href={qrPng} download={`${slug || "smart-reception"}-qr.png`}>
                        <Button type="button" variant="outline" size="sm" className="mt-2">
                          <Download className="h-3.5 w-3.5" /> Download QR PNG
                        </Button>
                      </a>
                    )}
                  </div>
                  {qrPng && (
                    <div className="flex justify-center">
                      <img
                        src={qrPng}
                        alt="Business QR Code"
                        className="h-44 w-44 rounded-md border border-[var(--border)] bg-white p-2"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={step === 1 || saving}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" /> Previous
            </Button>

            {step < 8 ? (
              <Button
                type="button"
                variant="accent"
                disabled={saving}
                onClick={() => persistStep(step + 1, false)}
              >
                {saving ? "Saving..." : "Save & Next"} <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="accent"
                disabled={saving}
                onClick={async () => {
                  const ok = await persistStep(8, true);
                  if (ok) router.push("/dashboard");
                }}
              >
                {saving ? "Activating..." : "Launch Business & Open Dashboard"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
