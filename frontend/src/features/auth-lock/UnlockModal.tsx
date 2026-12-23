"use client";

import { Eye, EyeOff, Lock } from "lucide-react";
import { useState, type FormEvent } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthLock } from "@/features/auth-lock/AuthLockContext";
import { ApiError } from "@/lib/api-client";

const unlockSchema = z.object({
  passphrase: z.string().trim().min(1, "Ingresa la clave maestra para desbloquear."),
});

export function UnlockModal() {
  const { isUnlockModalOpen, closeUnlockModal, unlock } = useAuthLock();
  const [passphrase, setPassphrase] = useState("");
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleOpenChange(open: boolean) {
    if (!open) {
      setPassphrase("");
      setErrorMessage(null);
      setShowPassphrase(false);
      closeUnlockModal();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = unlockSchema.safeParse({ passphrase });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Clave inválida.");
      return;
    }

    setIsSubmitting(true);
    try {
      await unlock(parsed.data.passphrase);
      setPassphrase("");
      setShowPassphrase(false);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setErrorMessage("Clave maestra incorrecta. Verifica e intenta nuevamente.");
        } else if (err.status === 429) {
          setErrorMessage(
            "Demasiados intentos fallidos. El candado está bloqueado temporalmente por seguridad.",
          );
        } else {
          setErrorMessage(err.message);
        }
      } else {
        setErrorMessage("No se pudo conectar con el servidor de autenticación.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isUnlockModalOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-crimson">
            <Lock className="h-4 w-4" />
            <span className="font-mono text-[11px] font-semibold tracking-[0.14em] uppercase">
              AUTH // ADMIN_LOCK
            </span>
          </div>
          <DialogTitle>DESBLOQUEAR MODO EDICIÓN</DialogTitle>
          <DialogDescription>
            Ingresa la clave maestra del archivo para habilitar la edición en vivo y la subida de
            archivos.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-passphrase">CLAVE MAESTRA</Label>
            <div className="relative">
              <Input
                id="admin-passphrase"
                type={showPassphrase ? "text" : "password"}
                value={passphrase}
                onChange={(event) => setPassphrase(event.target.value)}
                autoComplete="current-password"
                autoFocus
                placeholder="Ingresa tu clave maestra"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassphrase((prev) => !prev)}
                aria-label={showPassphrase ? "Ocultar clave" : "Mostrar clave"}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-muted transition-colors hover:text-crimson cursor-pointer"
              >
                {showPassphrase ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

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
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              CANCELAR
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={isSubmitting}>
              {isSubmitting ? "VERIFICANDO..." : "DESBLOQUEAR"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
