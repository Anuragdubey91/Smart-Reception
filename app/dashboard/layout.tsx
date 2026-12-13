import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { SupabaseEnvNotice } from "@/components/dashboard/env-notice";
import { Skeleton } from "@/components/ui/skeleton";

async function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
  const res = await requireDashboardContext();
  if (!res.configured || !res.ctx || !res.ctx.business) {
    return <SupabaseEnvNotice />;
  }

  return (
    <DashboardShell
      business={res.ctx.business}
      role={res.ctx.role ?? "OWNER"}
      isAdmin={Boolean(res.ctx.profile?.is_platform_admin)}
    >
      {children}
    </DashboardShell>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--surface)] p-8 space-y-4">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <DashboardLayoutInner>{children}</DashboardLayoutInner>
    </Suspense>
  );
}
