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
import { useAuthLock } from "@/features/auth-lock";
import type { LanguageItem } from "@/features/cv/types";
import { ApiError, createLanguage, patchLanguage } from "@/lib/api-client";

const languageSchema = z.object({
  name: z.string().trim().min(1, "El nombre del idioma es obligatorio."),
  level: z.string().trim().min(1, "El nivel es obligatorio."),
});

export interface LanguageEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  language?: LanguageItem;
}

export function LanguageEditorModal({ open, onOpenChange, language }: LanguageEditorModalProps) {
  const router = useRouter();
  const { notify } = useAuthLock();
  const isEdit = Boolean(language);

  const [name, setName] = useState(language?.name.es ?? "");
  const [level, setLevel] = useState(language?.level.es ?? "");
  const [certification, setCertification] = useState(language?.certification ?? "");
  const [displayOrder, setDisplayOrder] = useState(String(language?.display_order ?? 1));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = languageSchema.safeParse({ name, level });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Completa los campos obligatorios.");
      return;
    }

    const payload = {
      name: { es: parsed.data.name, en: language?.name.en ?? null },
      level: { es: parsed.data.level, en: language?.level.en ?? null },
      certification: certification.trim() || null,
      display_order: Number(displayOrder) || 0,
    };

    setIsSaving(true);
    try {
      if (language) {
        await patchLanguage(language.id, payload);
        notify("Idioma actualizado.");
      } else {
        await createLanguage(payload);
        notify("Idioma agregado.");
      }
      onOpenChange(false);
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("No se pudo guardar el idioma.");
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
            EDITOR // LANGUAGE
          </p>
          <DialogTitle>{isEdit ? "EDITAR IDIOMA" : "NUEVO IDIOMA"}</DialogTitle>
          <DialogDescription>Registra idioma, nivel y certificación opcional.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="lang-name">IDIOMA</Label>
            <Input id="lang-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lang-level">NIVEL</Label>
            <Input
              id="lang-level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              placeholder="Nivel B2"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_100px]">
            <div className="space-y-1.5">
              <Label htmlFor="lang-cert">CERTIFICACIÓN (OPCIONAL)</Label>
              <Input
                id="lang-cert"
                value={certification}
                onChange={(e) => setCertification(e.target.value)}
                placeholder="Linguaskill"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lang-order">ORDEN</Label>
              <Input
                id="lang-order"
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
              />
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
