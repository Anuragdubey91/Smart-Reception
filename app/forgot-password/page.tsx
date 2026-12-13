"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2 } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { forgotPasswordSchema } from "@/lib/validation/schemas";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type ForgotForm = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotForm>({ resolver: zodResolver(forgotPasswordSchema) });

  async function onSubmit(values: ForgotForm) {
    setError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (resetErr) {
        setError(resetErr.message);
        return;
      }
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reset email.");
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[var(--surface)] px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-6">
        <Link href="/" className="flex items-center justify-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--primary)] text-[var(--primary-foreground)]">
            <Building2 className="h-4 w-4" />
          </div>
          <span className="text-base font-semibold text-[var(--foreground)]">
            Smart Reception
          </span>
        </Link>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Reset your password</CardTitle>
            <CardDescription>
              Enter your account email and we&apos;ll send a secure reset link.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sent ? (
              <Alert variant="success">
                Password reset instructions have been sent if an account exists for that email.
              </Alert>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {error && <Alert variant="danger">{error}</Alert>}
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email Address</Label>
                  <Input id="email" type="email" {...register("email")} />
                  {errors.email && (
                    <p className="text-xs text-[var(--danger)]">{errors.email.message}</p>
                  )}
                </div>
                <Button type="submit" variant="accent" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? "Sending..." : "Send Reset Link"}
                </Button>
              </form>
            )}
            <p className="mt-4 text-center text-xs text-[var(--muted)]">
              <Link href="/login" className="text-[var(--accent)] hover:underline">
                Back to Sign In
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
