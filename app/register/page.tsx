"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2 } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { registerSchema } from "@/lib/validation/schemas";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  async function onSubmit(values: RegisterForm) {
    setError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { data, error: authErr } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: {
            full_name: values.fullName,
            phone: values.phone,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });

      if (authErr) {
        setError(authErr.message);
        return;
      }

      if (data.session) {
        router.push("/onboarding");
        router.refresh();
      } else {
        setVerificationSent(true);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Registration failed. Verify Supabase environment variables."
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
            <CardTitle className="text-lg">Create your business owner account</CardTitle>
            <CardDescription>
              After registration, you&apos;ll configure your business in our 8-step setup wizard.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {verificationSent ? (
              <Alert variant="success" className="space-y-2">
                <p className="font-medium">Verification email sent</p>
                <p>
                  Please click the confirmation link sent to your inbox to activate your account
                  and launch the business onboarding wizard.
                </p>
              </Alert>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {error && <Alert variant="danger">{error}</Alert>}

                <div className="space-y-1.5">
                  <Label htmlFor="fullName">Owner Full Name</Label>
                  <Input
                    id="fullName"
                    placeholder="Dr. Rajesh Sharma"
                    {...register("fullName")}
                  />
                  {errors.fullName && (
                    <p className="text-xs text-[var(--danger)]">{errors.fullName.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email">Work Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="rajesh@greenlifeclinic.in"
                    {...register("email")}
                  />
                  {errors.email && (
                    <p className="text-xs text-[var(--danger)]">{errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone">Mobile Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    {...register("phone")}
                  />
                  {errors.phone && (
                    <p className="text-xs text-[var(--danger)]">{errors.phone.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" type="password" {...register("password")} />
                  {errors.password && (
                    <p className="text-xs text-[var(--danger)]">{errors.password.message}</p>
                  )}
                </div>

                <Button type="submit" variant="accent" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? "Creating Account..." : "Register & Start Onboarding"}
                </Button>
              </form>
            )}

            <p className="mt-5 text-center text-xs text-[var(--muted)]">
              Already have an account?{" "}
              <Link href="/login" className="font-medium text-[var(--accent)] hover:underline">
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
