import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

export type HudFrameVariant = "surface" | "muted" | "transparent";

export interface HudFrameProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  variant?: HudFrameVariant;
  interactive?: boolean;
  cornerSize?: "sm" | "md";
}

const VARIANT_CLASSES: Record<HudFrameVariant, string> = {
  surface: "bg-surface",
  muted: "bg-surface-muted",
  transparent: "bg-transparent",
};

export function HudFrame({
  children,
  variant = "surface",
  interactive = false,
  cornerSize = "md",
  className,
  ...props
}: HudFrameProps) {
  const bracketDim = cornerSize === "sm" ? "h-2 w-2" : "h-2.5 w-2.5";

  return (
    <div
      className={cn(
        "relative rounded-[2px] border border-border-subtle transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
        VARIANT_CLASSES[variant],
        interactive && "hover:border-crimson",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -top-px -left-px border-t-2 border-l-2 border-crimson",
          bracketDim,
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -top-px -right-px border-t-2 border-r-2 border-crimson",
          bracketDim,
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -bottom-px -left-px border-b-2 border-l-2 border-crimson",
          bracketDim,
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -right-px -bottom-px border-r-2 border-b-2 border-crimson",
          bracketDim,
        )}
      />
      {children}
    </div>
  );
}
