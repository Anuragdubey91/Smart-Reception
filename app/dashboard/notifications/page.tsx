"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface NotificationRow {
  id: string;
  channel: string;
  event_type: string;
  title: string;
  body: string;
  status: string;
  error_message: string | null;
  read_at: string | null;
  created_at: string;
}

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    const res = await fetch("/api/dashboard/notifications");
    if (res.ok) {
      const data = await res.json();
      setItems(data.notifications ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    fetch("/api/dashboard/notifications")
      .then((r) => (r.ok ? r.json() : { notifications: [] }))
      .then((data) => {
        if (!active) return;
        setItems(data.notifications ?? []);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function markAllRead() {
    setLoading(true);
    await fetch("/api/dashboard/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    await fetchNotifications();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Notifications Log</h1>
          <p className="text-xs text-[var(--muted)]">
            Accurate delivery audit for in-app, email, and WhatsApp events.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={markAllRead}>
          Mark All Read
        </Button>
      </div>

      <Card className="divide-y divide-[var(--border)]">
        {loading ? (
          <div className="p-8 text-center text-xs text-[var(--muted)]">Loading notifications...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--muted)]">No notifications recorded yet.</div>
        ) : (
          items.map((n) => (
            <div key={n.id} className="p-4 flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold">{n.title}</span>
                  {!n.read_at && <Badge variant="accent">Unread</Badge>}
                </div>
                <p className="text-xs text-[var(--muted-foreground)]">{n.body}</p>
                {n.error_message && (
                  <p className="text-[11px] text-[var(--danger)]">Delivery note: {n.error_message}</p>
                )}
                <p className="text-[10px] text-[var(--muted)]">
                  {new Date(n.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{n.channel}</Badge>
                <Badge variant={n.status === "SENT" ? "success" : n.status === "FAILED" ? "danger" : "warning"}>
                  {n.status}
                </Badge>
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
