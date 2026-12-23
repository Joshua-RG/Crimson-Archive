import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[2px] font-mono text-xs font-medium uppercase tracking-[0.12em] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crimson disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        primary: "bg-crimson text-on-crimson border border-crimson hover:bg-crimson-hover",
        outline: "bg-transparent text-crimson border border-crimson hover:bg-crimson-soft",
        secondary:
          "bg-surface-muted text-ink-primary border border-border-subtle hover:border-border-strong",
        ghost:
          "bg-transparent text-ink-primary border border-transparent hover:bg-surface-muted hover:text-crimson",
        link: "bg-transparent text-ink-primary underline-offset-4 hover:text-crimson hover:underline p-0 h-auto",
      },
      size: {
        sm: "h-8 px-3 text-[11px]",
        default: "h-10 px-4",
        lg: "h-11 px-6",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Component = asChild ? Slot : "button";
  return <Component className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
