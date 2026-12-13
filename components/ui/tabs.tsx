"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface TabsProps {
  value: string;
  onValueChange: (val: string) => void;
  items: { value: string; label: string; badge?: string | number }[];
  className?: string;
}

export function Tabs({ value, onValueChange, items, className }: TabsProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1",
        className
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => onValueChange(item.value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
              active
                ? "bg-[var(--background)] text-[var(--foreground)] shadow-2xs border border-[var(--border)]"
                : "text-[var(--muted)] hover:text-[var(--foreground)] border border-transparent"
            )}
          >
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="rounded bg-[var(--surface)] px-1.5 py-0.2 text-[10px] tabular-nums text-[var(--muted-foreground)] border border-[var(--border)]">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
