import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function SupabaseEnvNotice() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--surface)] p-6">
      <div className="max-w-lg w-full rounded-lg border border-[var(--border)] bg-[var(--background)] p-6 space-y-4">
        <h1 className="text-lg font-semibold text-[var(--foreground)]">
          Database Configuration Required
        </h1>
        <Alert variant="warning">
          Supabase environment variables (<code>NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
          <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and{" "}
          <code>SUPABASE_SERVICE_ROLE_KEY</code>) are not configured in{" "}
          <code>.env.local</code>.
        </Alert>
        <p className="text-xs leading-relaxed text-[var(--muted-foreground)]">
          Copy <code>.env.example</code> to <code>.env.local</code>, apply the SQL migrations in{" "}
          <code>supabase/migrations/</code>, and restart the Next.js server to activate live
          authentication, onboarding, bookings, and AI reception.
        </p>
        <Link href="/">
          <Button variant="outline" size="sm">
            Back to Home
          </Button>
        </Link>
      </div>
    </div>
  );
}
