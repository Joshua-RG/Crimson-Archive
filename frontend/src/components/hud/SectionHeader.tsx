import type { ReactNode } from "react";

import { BrushDivider } from "@/components/hud/BrushDivider";
import { cn } from "@/lib/utils";

export interface SectionHeaderProps {
  index: string;
  title: string;
  action?: ReactNode;
  className?: string;
}

export function SectionHeader({ index, title, action, className }: SectionHeaderProps) {
  return (
    <header className={cn("space-y-2.5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <h2 className="flex shrink-0 items-baseline gap-2.5">
            <span className="font-mono text-sm font-semibold tracking-[0.15em] text-crimson uppercase">
              {index}
              {" //"}
            </span>
            <span className="font-display text-base font-semibold tracking-[0.1em] text-ink-primary uppercase sm:text-lg">
              {title}
            </span>
          </h2>
          <div className="hidden min-w-12 flex-1 sm:block">
            <BrushDivider />
          </div>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="sm:hidden">
        <BrushDivider weight="thin" />
      </div>
    </header>
  );
}
