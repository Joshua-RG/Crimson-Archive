"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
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
import { FileUploadField } from "@/features/cv/components/editor/FileUploadField";
import type { ExperienceItem, SkillItem } from "@/features/cv/types";
import { ApiError, createExperience, fetchAllSkills, patchExperience } from "@/lib/api-client";

const experienceSchema = z.object({
  company: z.string().trim().min(1, "La empresa o institución es obligatoria."),
  role: z.string().trim().min(1, "El cargo es obligatorio."),
  start_date: z.string().trim().min(1, "La fecha de inicio es obligatoria."),
});

export interface ExperienceEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  experience?: ExperienceItem;
}

export function ExperienceEditorModal({
  open,
  onOpenChange,
  experience,
}: ExperienceEditorModalProps) {
  const router = useRouter();
  const { notify } = useAuthLock();
  const isEdit = Boolean(experience);

  const [company, setCompany] = useState(experience?.company ?? "");
  const [role, setRole] = useState(experience?.role.es ?? "");
  const [startDate, setStartDate] = useState(experience?.start_date ?? "");
  const [endDate, setEndDate] = useState(experience?.end_date ?? "");
  const [isCurrent, setIsCurrent] = useState(experience?.is_current ?? false);
  const [location, setLocation] = useState(experience?.location ?? "");
  const [displayOrder, setDisplayOrder] = useState(String(experience?.display_order ?? 1));
  const [logoUrl, setLogoUrl] = useState<string | null>(experience?.company_logo_url ?? null);
  const [achievements, setAchievements] = useState<string[]>(
    experience?.achievements.map((item) => item.es) ?? [""],
  );
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>(
    experience?.skills.map((skill) => skill.id) ?? [],
  );
  const [availableSkills, setAvailableSkills] = useState<SkillItem[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    let active = true;
    fetchAllSkills(true)
      .then((skills) => {
        if (active) {
          setAvailableSkills(skills);
        }
      })
      .catch(() => {
        if (active) {
          setAvailableSkills([]);
        }
      });
    return () => {
      active = false;
    };
  }, [open]);

  function toggleSkill(skillId: string) {
    setSelectedSkillIds((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId],
    );
  }

  function updateAchievement(index: number, value: string) {
    setAchievements((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = experienceSchema.safeParse({ company, role, start_date: startDate });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Completa los campos obligatorios.");
      return;
    }

    const payload = {
      company: parsed.data.company,
      company_logo_url: logoUrl,
      role: { es: parsed.data.role, en: experience?.role.en ?? null },
      start_date: parsed.data.start_date,
      end_date: isCurrent ? null : endDate.trim() || null,
      is_current: isCurrent,
      location: location.trim() || null,
      achievements: achievements
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
        .map((es) => ({ es })),
      skill_ids: selectedSkillIds,
      display_order: Number(displayOrder) || 0,
    };

    setIsSaving(true);
    try {
      if (experience) {
        await patchExperience(experience.id, payload);
        notify("Experiencia actualizada.");
      } else {
        await createExperience(payload);
        notify("Experiencia agregada.");
      }
      onOpenChange(false);
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("No se pudo guardar la experiencia.");
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-crimson uppercase">
            EDITOR // EXPERIENCE
          </p>
          <DialogTitle>{isEdit ? "EDITAR EXPERIENCIA" : "NUEVA EXPERIENCIA"}</DialogTitle>
          <DialogDescription>
            Registra cargo, periodo, logo, logros principales y tecnologías vinculadas.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FileUploadField
            id="exp-logo-upload"
            label="LOGO DE EMPRESA"
            folder="logos"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            helperText="MAX 5 MB"
            currentUrl={logoUrl}
            onUploaded={setLogoUrl}
            onClear={() => setLogoUrl(null)}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="exp-company">EMPRESA / INSTITUCIÓN</Label>
              <Input
                id="exp-company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp-role">CARGO</Label>
              <Input id="exp-role" value={role} onChange={(e) => setRole(e.target.value)} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="exp-start">FECHA INICIO</Label>
              <Input
                id="exp-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp-end">FECHA FIN</Label>
              <Input
                id="exp-end"
                type="date"
                disabled={isCurrent}
                value={isCurrent ? "" : endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <label className="flex h-10 w-full items-center gap-2 rounded-[2px] border border-border-subtle bg-canvas px-3 font-mono text-xs text-ink-primary uppercase cursor-pointer">
                <input
                  type="checkbox"
                  checked={isCurrent}
                  onChange={(e) => setIsCurrent(e.target.checked)}
                  className="accent-crimson"
                />
                <span>ACTUAL</span>
              </label>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
            <div className="space-y-1.5">
              <Label htmlFor="exp-location">UBICACIÓN</Label>
              <Input
                id="exp-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Lima, Perú"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp-order">ORDEN</Label>
              <Input
                id="exp-order"
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2 border-t border-border-subtle pt-3">
            <div className="flex items-center justify-between">
              <Label>LOGROS</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAchievements((prev) => [...prev, ""])}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>AGREGAR LOGRO</span>
              </Button>
            </div>
            <div className="space-y-2">
              {achievements.map((item, idx) => (
                <div key={`ach-${idx}`} className="flex items-center gap-2">
                  <Input
                    value={item}
                    onChange={(e) => updateAchievement(idx, e.target.value)}
                    placeholder="Describe un logro medible..."
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Eliminar logro"
                    onClick={() => setAchievements((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-border-subtle pt-3">
            <Label>ETIQUETAS TECNOLÓGICAS VINCULADAS</Label>
            <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-[2px] border border-border-subtle bg-canvas p-2.5">
              {availableSkills.map((skill) => {
                const selected = selectedSkillIds.includes(skill.id);
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => toggleSkill(skill.id)}
                    className={`rounded-[2px] border px-2 py-0.5 font-mono text-[11px] uppercase transition-colors cursor-pointer ${
                      selected
                        ? "border-crimson bg-crimson text-on-crimson"
                        : "border-border-subtle bg-surface-muted text-ink-primary hover:border-crimson"
                    }`}
                  >
                    {skill.name}
                  </button>
                );
              })}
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
