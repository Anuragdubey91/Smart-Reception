import * as React from "react";
import { cn } from "@/lib/utils";

interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "success" | "warning" | "danger" | "info";
}

const variantClasses: Record<NonNullable<AlertProps["variant"]>, string> = {
  default: "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]",
  info: "border-blue-200 bg-[var(--accent-soft)] text-[var(--accent)] dark:border-blue-900",
  success: "border-emerald-200 bg-[var(--success-soft)] text-[var(--success)] dark:border-emerald-900",
  warning: "border-amber-200 bg-[var(--warning-soft)] text-[var(--warning)] dark:border-amber-900",
  danger: "border-red-200 bg-[var(--danger-soft)] text-[var(--danger)] dark:border-red-900",
};

export function Alert({ className, variant = "default", ...props }: AlertProps) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-md border px-3.5 py-2.5 text-xs leading-relaxed",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}
