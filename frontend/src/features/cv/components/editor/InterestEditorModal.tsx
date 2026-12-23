"use client";

import { useRouter } from "next/navigation";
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
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuthLock } from "@/features/auth-lock";
import type { InterestItem } from "@/features/cv/types";
import { ApiError, createInterest, patchInterest } from "@/lib/api-client";

const interestSchema = z.object({
  title: z.string().trim().min(1, "El título es obligatorio."),
  description: z.string().trim().min(1, "La descripción es obligatoria."),
});

export interface InterestEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  interest?: InterestItem;
}

export function InterestEditorModal({ open, onOpenChange, interest }: InterestEditorModalProps) {
  const router = useRouter();
  const { notify } = useAuthLock();
  const isEdit = Boolean(interest);

  const [title, setTitle] = useState(interest?.title.es ?? "");
  const [description, setDescription] = useState(interest?.description.es ?? "");
  const [iconKey, setIconKey] = useState(interest?.icon_key ?? "compass");
  const [linkUrl, setLinkUrl] = useState(interest?.link_url ?? "");
  const [displayOrder, setDisplayOrder] = useState(String(interest?.display_order ?? 1));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = interestSchema.safeParse({ title, description });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Completa los campos obligatorios.");
      return;
    }

    const payload = {
      title: { es: parsed.data.title, en: interest?.title.en ?? null },
      description: { es: parsed.data.description, en: interest?.description.en ?? null },
      icon_key: iconKey || null,
      link_url: linkUrl.trim() || null,
      display_order: Number(displayOrder) || 0,
    };

    setIsSaving(true);
    try {
      if (interest) {
        await patchInterest(interest.id, payload);
        notify("Interés actualizado.");
      } else {
        await createInterest(payload);
        notify("Interés agregado.");
      }
      onOpenChange(false);
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("No se pudo guardar el interés.");
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-crimson uppercase">
            EDITOR // INTEREST
          </p>
          <DialogTitle>{isEdit ? "EDITAR INTERÉS" : "NUEVO INTERÉS"}</DialogTitle>
          <DialogDescription>
            Configura tarjeta de bitácora personal y enlace opcional a colecciones futuras.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="interest-title">TÍTULO</Label>
            <Input id="interest-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="interest-desc">DESCRIPCIÓN</Label>
            <Textarea
              id="interest-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_100px]">
            <div className="space-y-1.5">
              <Label htmlFor="interest-icon">ÍCONO LUCIDE</Label>
              <Select
                id="interest-icon"
                value={iconKey}
                onChange={(e) => setIconKey(e.target.value)}
              >
                <option value="gamepad-2">Videojuegos (gamepad-2)</option>
                <option value="book-open">Lectura / Manga (book-open)</option>
                <option value="music">Música (music)</option>
                <option value="compass">General (compass)</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="interest-order">ORDEN</Label>
              <Input
                id="interest-order"
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="interest-link">ENLACE INTERNO O EXTERNO (OPCIONAL)</Label>
            <Input
              id="interest-link"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="/collections/games"
            />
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
              disabled={isSaving}
              onClick={() => onOpenChange(false)}
            >
              CANCELAR
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={isSaving}>
              {isSaving ? "GUARDANDO..." : "GUARDAR"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
