"use client";

import { AlertTriangle } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApiError } from "@/lib/api-client";

export interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  itemName: string;
  onConfirm: () => Promise<void>;
}

export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  itemName,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleConfirm() {
    setErrorMessage(null);
    setIsDeleting(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("No se pudo eliminar el registro.");
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-crimson">
            <AlertTriangle className="h-4 w-4" />
            <span className="font-mono text-[11px] font-semibold tracking-[0.14em] uppercase">
              CONFIRM // DELETE_RECORD
            </span>
          </div>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Esta acción eliminará permanentemente{" "}
            <span className="font-semibold text-ink-primary">{itemName}</span> de PostgreSQL.
          </DialogDescription>
        </DialogHeader>

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-[2px] border border-crimson-border bg-crimson-soft px-3 py-2 font-mono text-xs text-crimson"
          >
            {errorMessage}
          </div>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isDeleting}
            onClick={() => onOpenChange(false)}
          >
            CANCELAR
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={isDeleting}
            onClick={handleConfirm}
          >
            {isDeleting ? "ELIMINANDO..." : "ELIMINAR"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
