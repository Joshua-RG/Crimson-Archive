"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ComponentPropsWithoutRef, HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogPortal = DialogPrimitive.Portal;
export const DialogClose = DialogPrimitive.Close;

export function DialogOverlay({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      className={cn(
        "fixed inset-0 z-50 bg-ink-primary/45 backdrop-blur-[2px] transition-opacity duration-200",
        className,
      )}
      {...props}
    />
  );
}

export function DialogContent({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Content>) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        className={cn(
          "fixed top-1/2 left-1/2 z-50 flex max-h-[88vh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-[2px] border border-border-strong bg-surface p-6 text-ink-primary shadow-md focus:outline-none",
          className,
        )}
        {...props}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 border-crimson"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-px -right-px h-3 w-3 border-t-2 border-r-2 border-crimson"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-px -left-px h-3 w-3 border-b-2 border-l-2 border-crimson"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-px -bottom-px h-3 w-3 border-r-2 border-b-2 border-crimson"
        />

        <DialogPrimitive.Close
          aria-label="Cerrar ventana"
          className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-border-subtle text-ink-secondary transition-colors duration-200 hover:border-crimson hover:text-crimson focus:outline-none cursor-pointer"
        >
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">{children}</div>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

export function DialogHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mb-5 space-y-1.5 pr-8", className)} {...props} />;
}

export function DialogTitle({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn(
        "font-display text-lg font-semibold tracking-[0.08em] text-ink-primary uppercase",
        className,
      )}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn("text-xs leading-relaxed text-ink-secondary", className)}
      {...props}
    />
  );
}

export function DialogFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-border-subtle pt-4",
        className,
      )}
      {...props}
    />
  );
}
