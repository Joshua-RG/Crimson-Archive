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
import { Textarea } from "@/components/ui/textarea";
import { useAuthLock } from "@/features/auth-lock";
import { FileUploadField } from "@/features/cv/components/editor/FileUploadField";
import type { EducationItem } from "@/features/cv/types";
import { ApiError, createEducation, patchEducation } from "@/lib/api-client";

const educationSchema = z.object({
  institution: z.string().trim().min(1, "La institución es obligatoria."),
  degree: z.string().trim().min(1, "El grado o título es obligatorio."),
  start_date: z.string().trim().min(1, "La fecha de inicio es obligatoria."),
});

export interface EducationEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  education?: EducationItem;
}

export function EducationEditorModal({ open, onOpenChange, education }: EducationEditorModalProps) {
  const router = useRouter();
  const { notify } = useAuthLock();
  const isEdit = Boolean(education);

  const [institution, setInstitution] = useState(education?.institution ?? "");
  const [degree, setDegree] = useState(education?.degree.es ?? "");
  const [startDate, setStartDate] = useState(education?.start_date ?? "");
  const [endDate, setEndDate] = useState(education?.end_date ?? "");
  const [location, setLocation] = useState(education?.location ?? "");
  const [description, setDescription] = useState(education?.description?.es ?? "");
  const [displayOrder, setDisplayOrder] = useState(String(education?.display_order ?? 1));
  const [logoUrl, setLogoUrl] = useState<string | null>(education?.institution_logo_url ?? null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = educationSchema.safeParse({
      institution,
      degree,
      start_date: startDate,
    });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Completa los campos obligatorios.");
      return;
    }

    const payload = {
      institution: parsed.data.institution,
      institution_logo_url: logoUrl,
      degree: { es: parsed.data.degree, en: education?.degree.en ?? null },
      start_date: parsed.data.start_date,
      end_date: endDate.trim() || null,
      location: location.trim() || null,
      description: description.trim()
        ? { es: description.trim(), en: education?.description?.en ?? null }
        : null,
      display_order: Number(displayOrder) || 0,
    };

    setIsSaving(true);
    try {
      if (education) {
        await patchEducation(education.id, payload);
        notify("Educación actualizada.");
      } else {
        await createEducation(payload);
        notify("Registro de educación agregado.");
      }
      onOpenChange(false);
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("No se pudo guardar el registro de educación.");
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-crimson uppercase">
            EDITOR // EDUCATION
          </p>
          <DialogTitle>{isEdit ? "EDITAR EDUCACIÓN" : "NUEVA EDUCACIÓN"}</DialogTitle>
          <DialogDescription>
            Gestiona institución, grado académico, periodo y logo institucional.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FileUploadField
            id="edu-logo-upload"
            label="LOGO DE INSTITUCIÓN"
            folder="logos"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            helperText="MAX 5 MB"
            currentUrl={logoUrl}
            onUploaded={setLogoUrl}
            onClear={() => setLogoUrl(null)}
          />

          <div className="space-y-1.5">
            <Label htmlFor="edu-institution">INSTITUCIÓN</Label>
            <Input
              id="edu-institution"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edu-degree">GRADO / TÍTULO</Label>
            <Input id="edu-degree" value={degree} onChange={(e) => setDegree(e.target.value)} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edu-start">FECHA INICIO</Label>
              <Input
                id="edu-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edu-end">FECHA EGRESO / FIN</Label>
              <Input
                id="edu-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_110px]">
            <div className="space-y-1.5">
              <Label htmlFor="edu-location">UBICACIÓN</Label>
              <Input
                id="edu-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edu-order">ORDEN</Label>
              <Input
                id="edu-order"
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edu-desc">DESCRIPCIÓN O MENCIÓN (OPCIONAL)</Label>
            <Textarea
              id="edu-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
