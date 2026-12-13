import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[var(--primary)] text-[var(--primary-foreground)]",
        secondary: "border-[var(--border)] bg-[var(--surface)] text-[var(--muted-foreground)]",
        accent: "border-blue-200 bg-[var(--accent-soft)] text-[var(--accent)] dark:border-blue-900",
        success: "border-emerald-200 bg-[var(--success-soft)] text-[var(--success)] dark:border-emerald-900",
        warning: "border-amber-200 bg-[var(--warning-soft)] text-[var(--warning)] dark:border-amber-900",
        danger: "border-red-200 bg-[var(--danger-soft)] text-[var(--danger)] dark:border-red-900",
        outline: "border-[var(--border)] text-[var(--foreground)]",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
