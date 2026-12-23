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
import { useAuthLock } from "@/features/auth-lock";
import type { SkillCategory, SkillItem } from "@/features/cv/types";
import { ApiError, createSkill, patchSkill } from "@/lib/api-client";

const skillSchema = z.object({
  name: z.string().trim().min(1, "El nombre de la habilidad es obligatorio."),
  category: z.enum(["language", "framework", "database", "tool_cloud", "soft_skill"]),
});

export interface SkillEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  skill?: SkillItem;
}

export function SkillEditorModal({ open, onOpenChange, skill }: SkillEditorModalProps) {
  const router = useRouter();
  const { notify } = useAuthLock();
  const isEdit = Boolean(skill);

  const [name, setName] = useState(skill?.name ?? "");
  const [category, setCategory] = useState<SkillCategory>(skill?.category ?? "language");
  const [displayOrder, setDisplayOrder] = useState(String(skill?.display_order ?? 1));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = skillSchema.safeParse({ name, category });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Completa los campos obligatorios.");
      return;
    }

    const payload = {
      name: parsed.data.name,
      category: parsed.data.category,
      display_order: Number(displayOrder) || 0,
    };

    setIsSaving(true);
    try {
      if (skill) {
        await patchSkill(skill.id, payload);
        notify("Habilidad actualizada.");
      } else {
        await createSkill(payload);
        notify("Habilidad agregada.");
      }
      onOpenChange(false);
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("No se pudo guardar la habilidad.");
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
            EDITOR // SKILL
          </p>
          <DialogTitle>{isEdit ? "EDITAR HABILIDAD" : "NUEVA HABILIDAD"}</DialogTitle>
          <DialogDescription>
            Clasifica la habilidad dentro del sistema técnico o habilidades blandas.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="skill-name">NOMBRE</Label>
            <Input id="skill-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_100px]">
            <div className="space-y-1.5">
              <Label htmlFor="skill-category">CATEGORÍA</Label>
              <Select
                id="skill-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as SkillCategory)}
              >
                <option value="language">Lenguajes</option>
                <option value="framework">Frameworks y Librerías</option>
                <option value="database">Bases de Datos</option>
                <option value="tool_cloud">Herramientas y Nube</option>
                <option value="soft_skill">Habilidades Blandas</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="skill-order">ORDEN</Label>
              <Input
                id="skill-order"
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
