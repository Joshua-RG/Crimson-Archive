import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  active?: boolean;
}

export function StatusBadge({ active = true, className, children, ...props }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-[2px] border px-3 py-1 font-mono text-xs font-medium tracking-[0.12em] uppercase",
        active
          ? "border-crimson-border bg-crimson-soft text-crimson"
          : "border-border-subtle bg-surface-muted text-ink-secondary",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn("inline-block h-2 w-2 rotate-45", active ? "bg-crimson" : "bg-ink-muted")}
      />
      <span>{children}</span>
    </span>
  );
}
