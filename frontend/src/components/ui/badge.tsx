import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] transition-colors duration-200",
  {
    variants: {
      variant: {
        default: "border-border-subtle bg-surface-muted text-ink-primary",
        highlight: "border-crimson-border bg-crimson-soft text-crimson",
        solid: "border-crimson bg-crimson text-on-crimson",
        outline: "border-border-strong bg-transparent text-ink-secondary",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
