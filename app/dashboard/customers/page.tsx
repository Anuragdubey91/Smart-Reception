import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

async function Inner() {
  const { configured, ctx, db } = await requireDashboardContext();
  if (!configured || !ctx?.business || !db) return null;

  const [customersRes, bookingsRes] = await Promise.all([
    db.from("customers").select("*").eq("business_id", ctx.business.id).order("created_at", { ascending: false }).limit(200),
    db.from("bookings").select("customer_id").eq("business_id", ctx.business.id),
  ]);

  const counts = new Map<string, number>();
  for (const b of bookingsRes.data ?? []) {
    if (b.customer_id) counts.set(b.customer_id, (counts.get(b.customer_id) || 0) + 1);
  }
  const customers = customersRes.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Customers Directory</h1>
        <p className="text-xs text-[var(--muted)]">
          Verified customer profiles aggregated from AI, phone, walk-in, and web bookings.
        </p>
      </div>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Language</TableHead>
              <TableHead>Bookings</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-xs text-[var(--muted)] py-8">
                  No customers recorded yet.
                </TableCell>
              </TableRow>
            ) : (
              customers.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="text-xs font-medium">{c.full_name}</TableCell>
                  <TableCell className="text-xs font-mono">{c.phone}</TableCell>
                  <TableCell className="text-xs text-[var(--muted)]">{c.email || "-"}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{c.preferred_language.toUpperCase()}</Badge>
                  </TableCell>
                  <TableCell className="text-xs tabular-nums font-medium">
                    {counts.get(c.id) || 0}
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

export default function CustomersPage() {
  return <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading customers...</div>}><Inner /></Suspense>;
}
