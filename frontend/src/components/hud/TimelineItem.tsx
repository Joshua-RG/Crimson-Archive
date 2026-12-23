import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface TimelineItemProps {
  title: string;
  subtitle?: string;
  period: string;
  location?: string | null;
  isLast?: boolean;
  actions?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function TimelineItem({
  title,
  subtitle,
  period,
  location,
  isLast = false,
  actions,
  footer,
  children,
  className,
}: TimelineItemProps) {
  return (
    <article className={cn("relative flex gap-4 sm:gap-6", className)}>
      <div className="relative flex flex-col items-center pt-5">
        <span
          aria-hidden="true"
          className="relative z-10 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-crimson bg-canvas"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-crimson" />
        </span>
        {!isLast ? <span aria-hidden="true" className="mt-1 w-px flex-1 bg-border-strong" /> : null}
      </div>

      <div className={cn("min-w-0 flex-1", !isLast && "pb-6")}>
        <div className="rounded-[2px] border border-border-subtle bg-surface p-5 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-crimson md:p-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
            <div className="min-w-0">
              <h3 className="font-sans text-base font-semibold leading-snug text-ink-primary sm:text-lg">
                {title}
              </h3>
              {subtitle ? (
                <p className="mt-0.5 text-sm font-medium text-ink-secondary">{subtitle}</p>
              ) : null}
            </div>
            <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
              <p className="font-mono text-xs tracking-[0.08em] text-ink-secondary uppercase">
                {period}
                {location ? ` | ${location}` : ""}
              </p>
              {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
            </div>
          </div>

          <div className="mt-4 text-[15px] leading-relaxed text-ink-primary">{children}</div>

          {footer ? <div className="mt-4 flex flex-wrap gap-1.5">{footer}</div> : null}
        </div>
      </div>
    </article>
  );
}
