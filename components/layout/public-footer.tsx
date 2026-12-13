import Link from "next/link";
import { Building2 } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--primary)] text-[var(--primary-foreground)]">
                <Building2 className="h-3.5 w-3.5" />
              </div>
              <span className="text-sm font-semibold text-[var(--foreground)]">
                Smart Reception
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              AI-powered virtual receptionist and unified appointment management
              platform for clinics, hotels, salons, restaurants, and service businesses.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]">
              Product
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-[var(--muted)]">
              <li><Link href="/features" className="hover:text-[var(--foreground)]">Features</Link></li>
              <li><Link href="/how-it-works" className="hover:text-[var(--foreground)]">How It Works</Link></li>
              <li><Link href="/pricing" className="hover:text-[var(--foreground)]">Pricing</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]">
              Company
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-[var(--muted)]">
              <li><Link href="/about" className="hover:text-[var(--foreground)]">About</Link></li>
              <li><Link href="/contact" className="hover:text-[var(--foreground)]">Contact & Support</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]">
              Platform Access
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-[var(--muted)]">
              <li><Link href="/login" className="hover:text-[var(--foreground)]">Owner Sign In</Link></li>
              <li><Link href="/register" className="hover:text-[var(--foreground)]">Register Business</Link></li>
              <li><Link href="/forgot-password" className="hover:text-[var(--foreground)]">Reset Password</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)] sm:flex-row sm:items-center">
          <p>© 2026 Smart Reception. Built for reliable multi-channel operations.</p>
          <p>English &amp; Hindi Reception • Atomic Booking Engine</p>
        </div>
      </div>
    </footer>
  );
}
