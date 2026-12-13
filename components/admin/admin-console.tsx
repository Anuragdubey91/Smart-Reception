"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Shield, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { Alert } from "@/components/ui/alert";

interface AdminBusiness {
  id: string;
  name: string;
  slug: string;
  category: string;
  status: string;
  created_at: string;
  subscriptions?: { plan_tier: string; status: string; monthly_ai_used: number; monthly_ai_limit: number } | null;
  profiles?: { full_name: string; email: string } | null;
}

interface AdminSupport {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

interface AdminAudit {
  id: string;
  business_id: string | null;
  actor_type: string;
  action: string;
  entity_type: string;
  created_at: string;
}

export function AdminConsole() {
  const [tab, setTab] = useState("businesses");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [businesses, setBusinesses] = useState<AdminBusiness[]>([]);
  const [bookingsCount, setBookingsCount] = useState(0);
  const [profilesCount, setProfilesCount] = useState(0);
  const [support, setSupport] = useState<AdminSupport[]>([]);
  const [audits, setAudits] = useState<AdminAudit[]>([]);

  async function load() {
    const res = await fetch("/api/admin");
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Forbidden");
      return;
    }
    setError(null);
    setBusinesses(data.businesses ?? []);
    setBookingsCount((data.bookingsSummary ?? []).length);
    setProfilesCount((data.profiles ?? []).length);
    setSupport(data.supportRequests ?? []);
    setAudits(data.auditLogs ?? []);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin")
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (!active) return;
        setLoading(false);
        if (!ok) {
          setError(data.error || "Forbidden");
          return;
        }
        setError(null);
        setBusinesses(data.businesses ?? []);
        setBookingsCount((data.bookingsSummary ?? []).length);
        setProfilesCount((data.profiles ?? []).length);
        setSupport(data.supportRequests ?? []);
        setAudits(data.auditLogs ?? []);
      })
      .catch(() => {
        if (active) {
          setLoading(false);
          setError("Failed to load admin data.");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function updateBusinessStatus(businessId: string, status: string) {
    await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_BUSINESS_STATUS", businessId, status }),
    });
    load();
  }

  async function updatePlan(businessId: string, planTier: string) {
    await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_SUBSCRIPTION", businessId, planTier }),
    });
    load();
  }

  async function updateSupport(supportId: string, status: string) {
    await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_SUPPORT", supportId, status }),
    });
    load();
  }

  if (loading) {
    return <div className="p-8 text-xs text-[var(--muted)]">Loading platform admin console...</div>;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg p-8 space-y-4">
        <Alert variant="danger">{error}</Alert>
        <Link href="/dashboard">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--primary)] text-[var(--primary-foreground)]">
            <Shield className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Platform Admin Console</h1>
            <p className="text-xs text-[var(--muted)]">
              Manage registered businesses, subscriptions, support tickets, and system audits.
            </p>
          </div>
        </div>
        <Link href="/dashboard">
          <Button variant="outline" size="sm">Owner Dashboard</Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--muted)]">Businesses</p><p className="mt-1 text-2xl font-semibold tabular-nums">{businesses.length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--muted)]">Registered Accounts</p><p className="mt-1 text-2xl font-semibold tabular-nums">{profilesCount}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--muted)]">Total Platform Bookings</p><p className="mt-1 text-2xl font-semibold tabular-nums">{bookingsCount}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--muted)]">Open Support Tickets</p><p className="mt-1 text-2xl font-semibold tabular-nums">{support.filter((s) => s.status === "OPEN").length}</p></CardContent></Card>
      </div>

      <Tabs
        value={tab}
        onValueChange={setTab}
        items={[
          { value: "businesses", label: "Businesses & Plans", badge: businesses.length },
          { value: "support", label: "Support Requests", badge: support.length },
          { value: "audits", label: "Audit Events", badge: audits.length },
        ]}
      />

      {tab === "businesses" && (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Business</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Subscription</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {businesses.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="text-xs">
                    <p className="font-semibold">{b.name}</p>
                    <p className="font-mono text-[11px] text-[var(--muted)]">/b/{b.slug}</p>
                  </TableCell>
                  <TableCell className="text-xs">
                    <p>{b.profiles?.full_name || "-"}</p>
                    <p className="text-[var(--muted)]">{b.profiles?.email}</p>
                  </TableCell>
                  <TableCell><Badge variant="secondary">{b.category}</Badge></TableCell>
                  <TableCell>
                    <Select
                      className="h-8 text-xs w-32"
                      value={b.status}
                      onChange={(e) => updateBusinessStatus(b.id, e.target.value)}
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="DRAFT">DRAFT</option>
                      <option value="SUSPENDED">SUSPENDED</option>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Select
                      className="h-8 text-xs w-36"
                      value={b.subscriptions?.plan_tier || "STARTER"}
                      onChange={(e) => updatePlan(b.id, e.target.value)}
                    >
                      <option value="STARTER">STARTER</option>
                      <option value="GROWTH">GROWTH</option>
                      <option value="PRO">PRO</option>
                      <option value="ENTERPRISE">ENTERPRISE</option>
                    </Select>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {tab === "support" && (
        <Card className="divide-y divide-[var(--border)]">
          {support.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--muted)]">No support requests yet.</div>
          ) : (
            support.map((s) => (
              <div key={s.id} className="p-4 flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <p className="text-xs font-semibold">{s.subject}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">{s.message}</p>
                  <p className="text-[11px] text-[var(--muted)]">
                    From {s.name} ({s.email}) • {new Date(s.created_at).toLocaleString()}
                  </p>
                </div>
                <Select
                  className="h-8 w-36 text-xs"
                  value={s.status}
                  onChange={(e) => updateSupport(s.id, e.target.value)}
                >
                  <option value="OPEN">OPEN</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="RESOLVED">RESOLVED</option>
                </Select>
              </div>
            ))
          )}
        </Card>
      )}

      {tab === "audits" && (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {audits.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="text-xs tabular-nums">
                    {new Date(a.created_at).toLocaleString()}
                  </TableCell>
                  <TableCell><Badge variant="secondary">{a.actor_type}</Badge></TableCell>
                  <TableCell className="text-xs font-mono">{a.action}</TableCell>
                  <TableCell className="text-xs text-[var(--muted)]">{a.entity_type}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
