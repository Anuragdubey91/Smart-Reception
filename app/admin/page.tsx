import { Suspense } from "react";
import { AdminConsole } from "@/components/admin/admin-console";

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-[var(--surface)]">
      <Suspense fallback={<div className="p-8 text-xs text-[var(--muted)]">Loading admin panel...</div>}>
        <AdminConsole />
      </Suspense>
    </div>
  );
}
