"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Building2,
  Briefcase,
  Users,
  Layers,
  Clock,
  CalendarCheck,
  CalendarDays,
  UserCheck,
  Bot,
  MessageSquare,
  QrCode,
  Bell,
  BarChart3,
  Settings,
  UserPlus,
  CreditCard,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Moon,
  Sun,
  Shield,
} from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { Business, MemberRole } from "@/types/domain";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/bookings", label: "Bookings & Manual", icon: CalendarCheck },
  { href: "/dashboard/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/dashboard/services", label: "Services", icon: Briefcase },
  { href: "/dashboard/resources", label: "Resources", icon: Layers },
  { href: "/dashboard/staff", label: "Staff", icon: Users },
  { href: "/dashboard/availability", label: "Availability", icon: Clock },
  { href: "/dashboard/customers", label: "Customers", icon: UserCheck },
  { href: "/dashboard/ai-settings", label: "AI Receptionist", icon: Bot },
  { href: "/dashboard/conversations", label: "Conversations", icon: MessageSquare },
  { href: "/dashboard/qr", label: "QR & Public Link", icon: QrCode },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/reports", label: "Reports", icon: BarChart3 },
  { href: "/dashboard/profile", label: "Business Profile", icon: Building2 },
  { href: "/dashboard/team", label: "Team Members", icon: UserPlus },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
  { href: "/dashboard/subscription", label: "Subscription", icon: CreditCard },
];

export function DashboardShell({
  business,
  role,
  isAdmin,
  children,
}: {
  business: Business;
  role: MemberRole;
  isAdmin?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(false);

  function toggleDark() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
  }

  async function handleSignOut() {
    try {
      const supabase = createBrowserSupabaseClient();
      await supabase.auth.signOut();
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-4">
        <Link href="/dashboard" className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--primary)] text-[var(--primary-foreground)]">
            <Building2 className="h-3.5 w-3.5" />
          </div>
          <span className="truncate text-sm font-semibold text-[var(--foreground)]">
            {business.name}
          </span>
        </Link>
      </div>

      <div className="px-3 py-2.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
        <Badge variant={business.status === "ACTIVE" ? "success" : "warning"}>
          {business.status}
        </Badge>
        <span className="text-[11px] font-medium text-[var(--muted)]">{role}</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
                active
                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "text-[var(--muted-foreground)] hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}

        {isAdmin && (
          <Link
            href="/admin"
            onClick={() => setMobileOpen(false)}
            className="mt-2 flex items-center gap-2.5 rounded-md border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface)]"
          >
            <Shield className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Platform Admin</span>
          </Link>
        )}
      </nav>

      <div className="border-t border-[var(--border)] p-3 space-y-2">
        <Link
          href={`/b/${business.slug}`}
          target="_blank"
          className="flex items-center justify-between rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <span>Open Public Page</span>
          <ExternalLink className="h-3.5 w-3.5 text-[var(--muted)]" />
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleDark}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[var(--border)] px-2 py-1.5 text-xs text-[var(--muted-foreground)] hover:bg-[var(--surface)] cursor-pointer"
          >
            {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{dark ? "Light" : "Dark"}</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[var(--border)] px-2 py-1.5 text-xs text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--surface)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-[var(--border)] bg-[var(--background)] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--background)] px-4">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 text-[var(--foreground)] hover:bg-[var(--surface)]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate text-sm font-semibold">{business.name}</span>
          </div>
          <Link href={`/b/${business.slug}`} target="_blank" className="text-xs text-[var(--accent)] font-medium">
            Public Page
          </Link>
        </header>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-950/50"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative z-10 w-64 bg-[var(--background)] border-r border-[var(--border)] h-full">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="absolute right-2 top-3 rounded-md p-1 text-[var(--muted)]"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
              {sidebarContent}
            </aside>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
