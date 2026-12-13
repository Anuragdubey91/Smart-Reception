"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";

const TIERS = [
  { tier: "STARTER", price: "₹1,499/mo", limit: 500 },
  { tier: "GROWTH", price: "₹3,499/mo", limit: 2500 },
  { tier: "PRO", price: "₹7,999/mo", limit: 10000 },
  { tier: "ENTERPRISE", price: "Custom", limit: 100000 },
];

export function SubscriptionManager({
  businessId,
  subscription,
}: {
  businessId: string;
  subscription: {
    plan_tier: string;
    status: string;
    monthly_ai_limit: number;
    monthly_ai_used: number;
  } | null;
}) {
  const [currentTier, setCurrentTier] = useState(subscription?.plan_tier || "STARTER");
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function selectPlan(tier: string) {
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/dashboard/business", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId, subscriptionPlan: tier }),
    });
    setSaving(false);
    if (res.ok) {
      setCurrentTier(tier);
      setMsg(`Subscription plan updated to ${tier}.`);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Subscription &amp; Usage</h1>
        <p className="text-xs text-[var(--muted)]">Manage your SaaS plan tier and monthly AI conversation quota.</p>
      </div>
      {msg && <Alert variant="success">{msg}</Alert>}
      <Card>
        <CardHeader>
          <CardTitle>Current Plan: {currentTier}</CardTitle>
          <CardDescription>
            Status: {subscription?.status || "TRIAL"} • AI Conversations Used:{" "}
            {subscription?.monthly_ai_used ?? 0} / {subscription?.monthly_ai_limit ?? 500}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TIERS.map((t) => {
            const active = t.tier === currentTier;
            return (
              <div
                key={t.tier}
                className={`rounded-lg border p-4 space-y-3 ${
                  active ? "border-[var(--accent)] ring-1 ring-[var(--accent)]" : "border-[var(--border)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{t.tier}</span>
                  {active && <Badge variant="accent">Current</Badge>}
                </div>
                <p className="text-lg font-semibold tabular-nums">{t.price}</p>
                <p className="text-xs text-[var(--muted)]">{t.limit.toLocaleString()} AI chats / mo</p>
                <Button
                  size="sm"
                  variant={active ? "outline" : "accent"}
                  disabled={active || saving}
                  onClick={() => selectPlan(t.tier)}
                  className="w-full"
                >
                  {active ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Active
                    </>
                  ) : (
                    "Switch Plan"
                  )}
                </Button>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
