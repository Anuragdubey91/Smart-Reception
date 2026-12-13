import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)]">
      <PublicNavbar />
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-16 sm:px-6 space-y-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--foreground)]">
            About Smart Reception
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
            Smart Reception was engineered to solve a real operational problem faced by clinics,
            boutique hotels, salons, restaurants, and consultancies: customer inquiries happen
            across walk-ins, phone calls, and messaging simultaneously—yet most tools either
            offer a disconnected chatbot or force businesses into rigid calendars.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-5">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">
              Database-First Reliability
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
              Unlike generic chat widgets, our AI receptionist never invents prices or confirmations.
              Every slot check, temporary hold, and booking confirmation executes inside PostgreSQL
              transactions with strict tenant isolation.
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-5">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">
              Built for Multilingual India &amp; Global Teams
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
              Customers seamlessly converse in English, Hindi, or Hinglish—making front-desk
              automation accessible to every patient, guest, diner, and student.
            </p>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
