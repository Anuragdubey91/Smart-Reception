"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type {
  BookingMode,
  Business,
  BusinessFAQ,
  BusinessHours,
  BusinessSettings,
} from "@/types/domain";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function BusinessProfileForm({
  business,
  hours: initialHours,
}: {
  business: Business;
  hours: BusinessHours[];
}) {
  const [name, setName] = useState(business.name);
  const [slug, setSlug] = useState(business.slug);
  const [description, setDescription] = useState(business.description || "");
  const [phone, setPhone] = useState(business.phone || "");
  const [email, setEmail] = useState(business.email || "");
  const [address, setAddress] = useState(business.address || "");
  const [city, setCity] = useState(business.city || "");
  const [logoUrl, setLogoUrl] = useState(business.logo_url || "");
  const [status, setStatus] = useState(business.status);
  const [hours, setHours] = useState(initialHours);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "danger"; text: string } | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/dashboard/business", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId: business.id,
        profile: { name, slug, description, phone, email, address, city, logo_url: logoUrl, status },
        hours,
      }),
    });
    const data = await res.json();
    setSaving(false);
    setMsg(
      res.ok
        ? { type: "success", text: "Business profile and working hours updated." }
        : { type: "danger", text: data.error || "Update failed." }
    );
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Business Profile</h1>
        <p className="text-xs text-[var(--muted)]">Public identity, contact info, and weekly timings.</p>
      </div>
      {msg && <Alert variant={msg.type}>{msg.text}</Alert>}
      <Card>
        <CardHeader><CardTitle>General Information</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Business Name</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Public Slug</Label>
              <Input required value={slug} onChange={(e) => setSlug(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>Phone</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Public Status</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as Business["status"])}>
                <option value="ACTIVE">ACTIVE (Publicly Live)</option>
                <option value="DRAFT">DRAFT (Hidden)</option>
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2 space-y-1">
              <Label>Address</Label>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>City</Label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Logo URL</Label>
            <Input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Working Hours</CardTitle></CardHeader>
        <CardContent className="space-y-2">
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
                    value={h.open_time.slice(0, 5)}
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
                    value={h.close_time.slice(0, 5)}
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
        </CardContent>
      </Card>

      <Button type="submit" variant="accent" disabled={saving}>
        {saving ? "Saving..." : "Save Profile & Hours"}
      </Button>
    </form>
  );
}

export function AISettingsForm({
  businessId,
  settings,
  initialFaqs,
}: {
  businessId: string;
  settings: BusinessSettings;
  initialFaqs: BusinessFAQ[];
}) {
  const [state, setState] = useState(settings);
  const [faqs, setFaqs] = useState(initialFaqs);
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");
  const [faqLang, setFaqLang] = useState<"en" | "hi" | "both">("both");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function saveAI(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/dashboard/business", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId, settings: state }),
    });
    setSaving(false);
    if (res.ok) setMsg("AI Receptionist settings saved.");
  }

  async function addFaq(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/dashboard/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId,
        entity: "business_faqs",
        payload: { question: faqQ, answer: faqA, language: faqLang, is_active: true },
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setFaqs([...faqs, data.item]);
      setFaqQ("");
      setFaqA("");
    }
  }

  const hasEn = state.supported_languages.includes("en");
  const hasHi = state.supported_languages.includes("hi");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">AI Receptionist &amp; FAQs</h1>
        <p className="text-xs text-[var(--muted)]">
          Configure Gemini/Groq provider, English &amp; Hindi language rules, and verified FAQs.
        </p>
      </div>
      {msg && <Alert variant="success">{msg}</Alert>}

      <form onSubmit={saveAI} className="space-y-4">
        <Card>
          <CardHeader><CardTitle>AI Behavior &amp; Languages</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Enable Public AI Receptionist</p>
                <p className="text-xs text-[var(--muted)]">Allow customers on your public URL to chat and book.</p>
              </div>
              <Switch
                checked={state.ai_enabled}
                onCheckedChange={(v) => setState({ ...state, ai_enabled: v })}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Persona Name</Label>
                <Input
                  value={state.ai_persona_name}
                  onChange={(e) => setState({ ...state, ai_persona_name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Primary AI Provider</Label>
                <Select
                  value={state.ai_provider}
                  onChange={(e) => setState({ ...state, ai_provider: e.target.value as "GEMINI" | "GROQ" })}
                >
                  <option value="GEMINI">Gemini API (Primary)</option>
                  <option value="GROQ">Groq API (Primary)</option>
                </Select>
              </div>
            </div>

            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-xs font-medium">
                <Switch
                  checked={hasEn}
                  onCheckedChange={(v) => {
                    const next = new Set(state.supported_languages);
                    if (v) next.add("en"); else next.delete("en");
                    if (next.size === 0) next.add("en");
                    setState({ ...state, supported_languages: Array.from(next) });
                  }}
                />
                English
              </label>
              <label className="flex items-center gap-2 text-xs font-medium">
                <Switch
                  checked={hasHi}
                  onCheckedChange={(v) => {
                    const next = new Set(state.supported_languages);
                    if (v) next.add("hi"); else next.delete("hi");
                    if (next.size === 0) next.add("en");
                    setState({ ...state, supported_languages: Array.from(next) });
                  }}
                />
                Hindi / Hinglish
              </label>
            </div>

            <div className="space-y-1">
              <Label>English Welcome Message</Label>
              <Textarea
                rows={2}
                value={state.ai_welcome_en}
                onChange={(e) => setState({ ...state, ai_welcome_en: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Hindi Welcome Message</Label>
              <Textarea
                rows={2}
                value={state.ai_welcome_hi}
                onChange={(e) => setState({ ...state, ai_welcome_hi: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Verified Business Policies / Instructions</Label>
              <Textarea
                rows={3}
                value={state.ai_custom_instructions || ""}
                onChange={(e) => setState({ ...state, ai_custom_instructions: e.target.value })}
              />
            </div>
            <Button type="submit" variant="accent" size="sm" disabled={saving}>
              {saving ? "Saving..." : "Save AI Settings"}
            </Button>
          </CardContent>
        </Card>
      </form>

      <Card>
        <CardHeader>
          <CardTitle>Verified Business FAQs</CardTitle>
          <CardDescription>The AI reads these FAQs via get_business_info before answering customer doubts.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={addFaq} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2 space-y-1">
                <Label>Question</Label>
                <Input required value={faqQ} onChange={(e) => setFaqQ(e.target.value)} placeholder="Is parking available?" />
              </div>
              <div className="space-y-1">
                <Label>Language</Label>
                <Select value={faqLang} onChange={(e) => setFaqLang(e.target.value as "en" | "hi" | "both")}>
                  <option value="both">English &amp; Hindi</option>
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Verified Answer</Label>
              <Textarea required rows={2} value={faqA} onChange={(e) => setFaqA(e.target.value)} />
            </div>
            <Button type="submit" variant="outline" size="sm">
              <Plus className="h-3.5 w-3.5" /> Add FAQ
            </Button>
          </form>

          {faqs.length > 0 && (
            <div className="divide-y divide-[var(--border)] rounded-md border border-[var(--border)]">
              {faqs.map((f) => (
                <div key={f.id} className="flex items-start justify-between gap-3 p-3 text-xs">
                  <div>
                    <p className="font-semibold">{f.question}</p>
                    <p className="mt-1 text-[var(--muted-foreground)]">{f.answer}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={async () => {
                      const res = await fetch(`/api/dashboard/catalog?businessId=${businessId}&entity=business_faqs&id=${f.id}`, { method: "DELETE" });
                      if (res.ok) setFaqs(faqs.filter((x) => x.id !== f.id));
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function BusinessSettingsForm({
  businessId,
  settings,
}: {
  businessId: string;
  settings: BusinessSettings;
}) {
  const [state, setState] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/dashboard/business", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId, settings: state }),
    });
    setSaving(false);
    if (res.ok) setMsg("Operational settings saved.");
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Business &amp; Booking Settings</h1>
        <p className="text-xs text-[var(--muted)]">
          Control confirmation modes, emergency closures, hold expiration, and notification channels.
        </p>
      </div>
      {msg && <Alert variant="success">{msg}</Alert>}
      <Card>
        <CardContent className="p-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>Default Confirmation Mode</Label>
              <Select
                value={state.default_booking_mode}
                onChange={(e) => setState({ ...state, default_booking_mode: e.target.value as BookingMode })}
              >
                <option value="AUTO_CONFIRM">Automatic Confirmation</option>
                <option value="OWNER_APPROVAL">Owner Approval Required</option>
                <option value="HYBRID">Hybrid (Per-Service/Resource Override)</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Temporary Hold TTL (minutes)</Label>
              <Input
                type="number"
                min={2}
                max={60}
                value={state.hold_ttl_minutes}
                onChange={(e) => setState({ ...state, hold_ttl_minutes: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <Label>Currency</Label>
              <Select value={state.currency} onChange={(e) => setState({ ...state, currency: e.target.value })}>
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </Select>
            </div>
          </div>

          <div className="rounded-md border border-[var(--border)] p-4 space-y-3 bg-[var(--danger-soft)]/30">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-[var(--danger)]">Emergency Closure Mode</p>
                <p className="text-xs text-[var(--muted)]">
                  Immediately blocks new AI and public bookings and informs customers.
                </p>
              </div>
              <Switch
                checked={state.emergency_closed}
                onCheckedChange={(v) => setState({ ...state, emergency_closed: v })}
              />
            </div>
            {state.emergency_closed && (
              <Input
                value={state.emergency_closure_reason || ""}
                onChange={(e) => setState({ ...state, emergency_closure_reason: e.target.value })}
                placeholder="e.g., Clinic closed today due to emergency; reopening tomorrow at 9 AM."
              />
            )}
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-xs font-medium">
              <Switch
                checked={state.email_notifications_enabled}
                onCheckedChange={(v) => setState({ ...state, email_notifications_enabled: v })}
              />
              Email Notifications (requires RESEND_API_KEY)
            </label>
            <label className="flex items-center gap-2 text-xs font-medium">
              <Switch
                checked={state.whatsapp_enabled}
                onCheckedChange={(v) => setState({ ...state, whatsapp_enabled: v })}
              />
              WhatsApp Integration Ready
            </label>
          </div>

          <Button type="submit" variant="accent" size="sm" disabled={saving}>
            {saving ? "Saving..." : "Save Settings"}
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}

export function TeamManager({
  businessId,
  initialMembers,
}: {
  businessId: string;
  initialMembers: {
    id: string;
    role: string;
    invited_email: string | null;
    is_active: boolean;
    profiles?: { full_name: string; email: string } | null;
  }[];
}) {
  const [members, setMembers] = useState(initialMembers);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("RECEPTIONIST");
  const [err, setErr] = useState<string | null>(null);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const res = await fetch("/api/dashboard/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId, email, role }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Could not add team member");
      return;
    }
    setMembers([...members, data.member]);
    setEmail("");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Team Members</h1>
        <p className="text-xs text-[var(--muted)]">
          Grant role-based dashboard access to receptionists, managers, and staff.
        </p>
      </div>
      <Card>
        <CardHeader><CardTitle>Add Team Member</CardTitle></CardHeader>
        <CardContent>
          {err && <Alert variant="danger" className="mb-3">{err}</Alert>}
          <form onSubmit={invite} className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[220px] space-y-1">
              <Label>Staff Email</Label>
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="desk@clinic.in" />
            </div>
            <div className="w-44 space-y-1">
              <Label>Role</Label>
              <Select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="RECEPTIONIST">RECEPTIONIST</option>
                <option value="MANAGER">MANAGER</option>
                <option value="ADMIN">ADMIN</option>
                <option value="STAFF">STAFF</option>
              </Select>
            </div>
            <Button type="submit" variant="accent" size="sm">Add Member</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="text-xs">
                  <p className="font-medium">{m.profiles?.full_name || m.invited_email}</p>
                  <p className="text-[var(--muted)]">{m.profiles?.email || m.invited_email}</p>
                </TableCell>
                <TableCell><Badge variant="secondary">{m.role}</Badge></TableCell>
                <TableCell className="text-right">
                  {m.role !== "OWNER" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        const res = await fetch(`/api/dashboard/team?businessId=${businessId}&id=${m.id}`, { method: "DELETE" });
                        if (res.ok) setMembers(members.filter((x) => x.id !== m.id));
                      }}
                    >
                      Remove
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
