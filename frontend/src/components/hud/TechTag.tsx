import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export type TechTagVariant = "default" | "highlight" | "solid";

export interface TechTagProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: TechTagVariant;
}

const TECH_TAG_STYLES: Record<TechTagVariant, string> = {
  default: "border-border-subtle bg-surface-muted text-ink-primary hover:border-border-strong",
  highlight: "border-crimson-border bg-crimson-soft text-crimson",
  solid: "border-crimson bg-crimson text-on-crimson",
};

export function TechTag({ variant = "default", className, ...props }: TechTagProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-medium tracking-[0.08em] uppercase transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
        TECH_TAG_STYLES[variant],
        className,
      )}
      {...props}
    />
  );
}
