"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2 } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { loginSchema } from "@/lib/validation/schemas";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: LoginForm) {
    setError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (authErr) {
        setError(authErr.message);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Authentication failed. Verify Supabase environment variables."
      );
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
            <CardTitle className="text-lg">Sign in to your dashboard</CardTitle>
            <CardDescription>
              Access your unified bookings, calendar, and AI receptionist settings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {error && <Alert variant="danger">{error}</Alert>}

              <div className="space-y-1.5">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="owner@business.com"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs text-[var(--danger)]">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-[var(--accent)] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  {...register("password")}
                />
                {errors.password && (
                  <p className="text-xs text-[var(--danger)]">{errors.password.message}</p>
                )}
              </div>

              <Button type="submit" variant="accent" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Signing in..." : "Sign In"}
              </Button>
            </form>

            <p className="mt-5 text-center text-xs text-[var(--muted)]">
              New to Smart Reception?{" "}
              <Link href="/register" className="font-medium text-[var(--accent)] hover:underline">
                Register your business
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
