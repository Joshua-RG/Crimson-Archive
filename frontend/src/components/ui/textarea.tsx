import type { TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "min-h-24 w-full rounded-[2px] border border-border-subtle bg-canvas px-3 py-2 text-sm leading-relaxed text-ink-primary placeholder:text-ink-muted transition-colors duration-200 focus:border-crimson focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
