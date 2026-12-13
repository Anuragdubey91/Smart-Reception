"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { formatCurrency } from "@/lib/utils";
import type {
  AvailabilityException,
  AvailabilityRule,
  ResourceItem,
  ResourceType,
  ServiceItem,
  StaffMember,
} from "@/types/domain";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function ServicesManager({
  businessId,
  initialServices,
}: {
  businessId: string;
  initialServices: ServiceItem[];
}) {
  const [items, setItems] = useState(initialServices);
  const [name, setName] = useState("");
  const [duration, setDuration] = useState(30);
  const [price, setPrice] = useState(500);
  const [mode, setMode] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function addService(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    const res = await fetch("/api/dashboard/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId,
        entity: "services",
        payload: {
          name,
          duration_minutes: duration,
          price_amount: price,
          booking_mode_override: mode || null,
          is_active: true,
        },
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setErr(data.error || "Could not add service");
      return;
    }
    setItems([...items, data.item]);
    setName("");
  }

  async function deleteItem(id: string) {
    const res = await fetch(
      `/api/dashboard/catalog?businessId=${businessId}&entity=services&id=${id}`,
      { method: "DELETE" }
    );
    if (res.ok) setItems(items.filter((i) => i.id !== id));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Services &amp; Pricing</h1>
        <p className="text-xs text-[var(--muted)]">
          Authoritative services and fees used by both the AI receptionist and manual desk.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add New Service</CardTitle>
        </CardHeader>
        <CardContent>
          {err && <Alert variant="danger" className="mb-3">{err}</Alert>}
          <form onSubmit={addService} className="grid gap-3 sm:grid-cols-5 items-end">
            <div className="sm:col-span-2 space-y-1">
              <Label>Service Name</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Dental Checkup" />
            </div>
            <div className="space-y-1">
              <Label>Duration (min)</Label>
              <Input type="number" min={5} value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Price (INR)</Label>
              <Input type="number" min={0} value={price} onChange={(e) => setPrice(Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Hybrid Override</Label>
              <Select value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="">Use Business Default</option>
                <option value="AUTO_CONFIRM">Auto Confirm</option>
                <option value="OWNER_APPROVAL">Owner Approval</option>
              </Select>
            </div>
            <div className="sm:col-span-5">
              <Button type="submit" variant="accent" size="sm" disabled={saving}>
                <Plus className="h-3.5 w-3.5" /> {saving ? "Saving..." : "Add Service"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Service</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Mode Override</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-xs text-[var(--muted)] py-6">
                  No services configured yet.
                </TableCell>
              </TableRow>
            ) : (
              items.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="text-xs font-medium">{s.name}</TableCell>
                  <TableCell className="text-xs tabular-nums">{s.duration_minutes} mins</TableCell>
                  <TableCell className="text-xs tabular-nums font-medium">
                    {formatCurrency(Number(s.price_amount), s.currency)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{s.booking_mode_override || "DEFAULT"}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => deleteItem(s.id)}>
                      <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

export function StaffManager({
  businessId,
  initialStaff,
}: {
  businessId: string;
  initialStaff: StaffMember[];
}) {
  const [items, setItems] = useState(initialStaff);
  const [name, setName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  async function addStaff(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/dashboard/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId,
        entity: "staff",
        payload: { name, role_title: roleTitle, specialization, phone, is_active: true },
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (res.ok) {
      setItems([...items, data.item]);
      setName("");
      setRoleTitle("");
      setSpecialization("");
      setPhone("");
    }
  }

  async function remove(id: string) {
    const res = await fetch(
      `/api/dashboard/catalog?businessId=${businessId}&entity=staff&id=${id}`,
      { method: "DELETE" }
    );
    if (res.ok) setItems(items.filter((i) => i.id !== id));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Staff Management</h1>
        <p className="text-xs text-[var(--muted)]">Doctors, stylists, counselors, and consultants.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Add Staff Member</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={addStaff} className="grid gap-3 sm:grid-cols-4 items-end">
            <div className="space-y-1">
              <Label>Full Name</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Dr. Neha Kapoor" />
            </div>
            <div className="space-y-1">
              <Label>Role / Title</Label>
              <Input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="Senior Dentist" />
            </div>
            <div className="space-y-1">
              <Label>Specialization</Label>
              <Input value={specialization} onChange={(e) => setSpecialization(e.target.value)} placeholder="Orthodontics" />
            </div>
            <div className="space-y-1">
              <Label>Phone</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 ..." />
            </div>
            <div className="sm:col-span-4">
              <Button type="submit" variant="accent" size="sm" disabled={saving}>
                <Plus className="h-3.5 w-3.5" /> Add Staff
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Specialization</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center text-xs text-[var(--muted)] py-6">No staff added yet.</TableCell></TableRow>
            ) : (
              items.map((st) => (
                <TableRow key={st.id}>
                  <TableCell className="text-xs font-medium">{st.name}</TableCell>
                  <TableCell className="text-xs">{st.role_title || "-"}</TableCell>
                  <TableCell className="text-xs">{st.specialization || "-"}</TableCell>
                  <TableCell className="text-xs">{st.phone || "-"}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => remove(st.id)}>
                      <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

export function ResourcesManager({
  businessId,
  initialResources,
  staff,
}: {
  businessId: string;
  initialResources: ResourceItem[];
  staff: StaffMember[];
}) {
  const [items, setItems] = useState(initialResources);
  const [name, setName] = useState("");
  const [type, setType] = useState<ResourceType>("DOCTOR");
  const [capacity, setCapacity] = useState(1);
  const [quantity, setQuantity] = useState(1);
  const [staffId, setStaffId] = useState("");
  const [priceOverride, setPriceOverride] = useState("");
  const [saving, setSaving] = useState(false);

  async function addResource(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/dashboard/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId,
        entity: "resources",
        payload: {
          name,
          resource_type: type,
          capacity,
          quantity,
          staff_id: staffId || null,
          base_price_override: priceOverride ? Number(priceOverride) : null,
          is_active: true,
        },
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (res.ok) {
      setItems([...items, data.item]);
      setName("");
      setPriceOverride("");
    }
  }

  async function remove(id: string) {
    const res = await fetch(
      `/api/dashboard/catalog?businessId=${businessId}&entity=resources&id=${id}`,
      { method: "DELETE" }
    );
    if (res.ok) setItems(items.filter((i) => i.id !== id));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Resources Management</h1>
        <p className="text-xs text-[var(--muted)]">
          Manage doctors, hotel rooms, restaurant tables, salon stations, and capacities.
        </p>
      </div>
      <Card>
        <CardHeader><CardTitle>Add Resource</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={addResource} className="grid gap-3 sm:grid-cols-6 items-end">
            <div className="sm:col-span-2 space-y-1">
              <Label>Resource Name</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Deluxe Suite / Table 5" />
            </div>
            <div className="space-y-1">
              <Label>Type</Label>
              <Select value={type} onChange={(e) => setType(e.target.value as ResourceType)}>
                <option value="DOCTOR">DOCTOR</option>
                <option value="ROOM">ROOM</option>
                <option value="TABLE">TABLE</option>
                <option value="STAFF_STATION">STAFF_STATION</option>
                <option value="CONSULTANT">CONSULTANT</option>
                <option value="GENERIC">GENERIC</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Capacity</Label>
              <Input type="number" min={1} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Inventory Qty</Label>
              <Input type="number" min={1} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Linked Staff</Label>
              <Select value={staffId} onChange={(e) => setStaffId(e.target.value)}>
                <option value="">None</option>
                {staff.map((st) => (
                  <option key={st.id} value={st.id}>{st.name}</option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2 space-y-1">
              <Label>Rate Override (optional)</Label>
              <Input type="number" value={priceOverride} onChange={(e) => setPriceOverride(e.target.value)} placeholder="Nightly / Consultation fee" />
            </div>
            <div className="sm:col-span-4">
              <Button type="submit" variant="accent" size="sm" disabled={saving}>
                <Plus className="h-3.5 w-3.5" /> Add Resource
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Capacity</TableHead>
              <TableHead>Quantity</TableHead>
              <TableHead>Rate Override</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center text-xs text-[var(--muted)] py-6">No resources configured.</TableCell></TableRow>
            ) : (
              items.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="text-xs font-medium">{r.name}</TableCell>
                  <TableCell><Badge variant="secondary">{r.resource_type}</Badge></TableCell>
                  <TableCell className="text-xs tabular-nums">{r.capacity}</TableCell>
                  <TableCell className="text-xs tabular-nums">{r.quantity}</TableCell>
                  <TableCell className="text-xs tabular-nums">
                    {r.base_price_override !== null ? formatCurrency(Number(r.base_price_override)) : "Service Default"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => remove(r.id)}>
                      <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

export function AvailabilityManager({
  businessId,
  resources,
  initialRules,
  initialExceptions,
}: {
  businessId: string;
  resources: ResourceItem[];
  initialRules: AvailabilityRule[];
  initialExceptions: AvailabilityException[];
}) {
  const [rules, setRules] = useState(initialRules);
  const [exceptions, setExceptions] = useState(initialExceptions);

  const [resourceId, setResourceId] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [interval, setInterval] = useState(30);

  const [exDate, setExDate] = useState(new Date().toISOString().slice(0, 10));
  const [exResId, setExResId] = useState("");
  const [exClosed, setExClosed] = useState(true);
  const [exMultiplier, setExMultiplier] = useState("");
  const [exReason, setExReason] = useState("");

  async function addRule(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/dashboard/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId,
        entity: "availability_rules",
        payload: {
          resource_id: resourceId || null,
          day_of_week: dayOfWeek,
          start_time: startTime,
          end_time: endTime,
          slot_interval_minutes: interval,
          is_active: true,
        },
      }),
    });
    const data = await res.json();
    if (res.ok) setRules([...rules, data.item]);
  }

  async function addException(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/dashboard/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId,
        entity: "availability_exceptions",
        payload: {
          resource_id: exResId || null,
          exception_date: exDate,
          is_closed: exClosed,
          price_multiplier: !exClosed && exMultiplier ? Number(exMultiplier) : null,
          reason: exReason || null,
        },
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setExceptions([...exceptions, data.item]);
      setExReason("");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Availability &amp; Seasonal Rules</h1>
        <p className="text-xs text-[var(--muted)]">
          Set doctor/staff shift rules, holiday closures, and hotel seasonal pricing overrides.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Resource Weekly Shift Rule</CardTitle>
          <CardDescription>Overrides default business hours for a specific doctor, stylist, or resource.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={addRule} className="grid gap-3 sm:grid-cols-5 items-end">
            <div className="space-y-1">
              <Label>Resource</Label>
              <Select value={resourceId} onChange={(e) => setResourceId(e.target.value)}>
                <option value="">All Resources</option>
                {resources.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Day</Label>
              <Select value={dayOfWeek} onChange={(e) => setDayOfWeek(Number(e.target.value))}>
                {DAYS.map((d, i) => (
                  <option key={d} value={i}>{d}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Start</Label>
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>End</Label>
              <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Interval (min)</Label>
              <Input type="number" min={5} value={interval} onChange={(e) => setInterval(Number(e.target.value))} />
            </div>
            <div className="sm:col-span-5">
              <Button type="submit" variant="accent" size="sm">
                <Plus className="h-3.5 w-3.5" /> Add Shift Rule
              </Button>
            </div>
          </form>

          {rules.length > 0 && (
            <div className="divide-y divide-[var(--border)] rounded-md border border-[var(--border)]">
              {rules.map((rl) => (
                <div key={rl.id} className="flex items-center justify-between px-3 py-2 text-xs">
                  <span>
                    <strong>{DAYS[rl.day_of_week]}</strong> • {rl.start_time.slice(0, 5)} – {rl.end_time.slice(0, 5)} ({rl.slot_interval_minutes}m)
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      const res = await fetch(`/api/dashboard/catalog?businessId=${businessId}&entity=availability_rules&id=${rl.id}`, { method: "DELETE" });
                      if (res.ok) setRules(rules.filter((x) => x.id !== rl.id));
                    }}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Date Exceptions &amp; Seasonal Pricing</CardTitle>
          <CardDescription>Mark closed holidays or set peak-season room multipliers.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={addException} className="grid gap-3 sm:grid-cols-5 items-end">
            <div className="space-y-1">
              <Label>Date</Label>
              <Input type="date" value={exDate} onChange={(e) => setExDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Resource</Label>
              <Select value={exResId} onChange={(e) => setExResId(e.target.value)}>
                <option value="">Entire Business</option>
                {resources.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Exception Type</Label>
              <Select value={exClosed ? "CLOSED" : "SEASONAL"} onChange={(e) => setExClosed(e.target.value === "CLOSED")}>
                <option value="CLOSED">Holiday / Closed</option>
                <option value="SEASONAL">Seasonal Price Multiplier</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Multiplier (e.g. 1.25)</Label>
              <Input disabled={exClosed} value={exMultiplier} onChange={(e) => setExMultiplier(e.target.value)} placeholder="1.25" />
            </div>
            <div className="space-y-1">
              <Label>Reason</Label>
              <Input value={exReason} onChange={(e) => setExReason(e.target.value)} placeholder="Diwali / Weekend Peak" />
            </div>
            <div className="sm:col-span-5">
              <Button type="submit" variant="accent" size="sm">
                <Plus className="h-3.5 w-3.5" /> Add Exception
              </Button>
            </div>
          </form>

          {exceptions.length > 0 && (
            <div className="divide-y divide-[var(--border)] rounded-md border border-[var(--border)]">
              {exceptions.map((ex) => (
                <div key={ex.id} className="flex items-center justify-between px-3 py-2 text-xs">
                  <span>
                    <strong className="font-mono">{ex.exception_date}</strong> •{" "}
                    {ex.is_closed ? "Closed" : `${ex.price_multiplier || 1}x Seasonal Rate`}
                    {ex.reason ? ` (${ex.reason})` : ""}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      const res = await fetch(`/api/dashboard/catalog?businessId=${businessId}&entity=availability_exceptions&id=${ex.id}`, { method: "DELETE" });
                      if (res.ok) setExceptions(exceptions.filter((x) => x.id !== ex.id));
                    }}
                  >
                    Remove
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
