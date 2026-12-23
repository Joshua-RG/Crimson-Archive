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
import { FileUploadField } from "@/features/cv/components/editor/FileUploadField";
import type { CertificationItem } from "@/features/cv/types";
import { ApiError, createCertification, patchCertification } from "@/lib/api-client";

const certificationSchema = z.object({
  name: z.string().trim().min(1, "El nombre del curso o certificación es obligatorio."),
  issuer: z.string().trim().min(1, "La entidad emisora es obligatoria."),
  issue_date: z.string().trim().min(1, "La fecha de emisión es obligatoria."),
});

export interface CertificationEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  certification?: CertificationItem;
}

export function CertificationEditorModal({
  open,
  onOpenChange,
  certification,
}: CertificationEditorModalProps) {
  const router = useRouter();
  const { notify } = useAuthLock();
  const isEdit = Boolean(certification);

  const [name, setName] = useState(certification?.name.es ?? "");
  const [issuer, setIssuer] = useState(certification?.issuer ?? "");
  const [issueDate, setIssueDate] = useState(certification?.issue_date ?? "");
  const [distinction, setDistinction] = useState(certification?.distinction?.es ?? "");
  const [credentialUrl, setCredentialUrl] = useState(certification?.credential_url ?? "");
  const [issuerLogoUrl, setIssuerLogoUrl] = useState<string | null>(
    certification?.issuer_logo_url ?? null,
  );
  const [certificateImageUrl, setCertificateImageUrl] = useState<string | null>(
    certification?.certificate_image_url ?? null,
  );
  const [displayOrder, setDisplayOrder] = useState(String(certification?.display_order ?? 1));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = certificationSchema.safeParse({ name, issuer, issue_date: issueDate });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Completa los campos obligatorios.");
      return;
    }

    const payload = {
      name: { es: parsed.data.name, en: certification?.name.en ?? null },
      issuer: parsed.data.issuer,
      issuer_logo_url: issuerLogoUrl,
      issue_date: parsed.data.issue_date,
      distinction: distinction.trim()
        ? { es: distinction.trim(), en: certification?.distinction?.en ?? null }
        : null,
      credential_url: credentialUrl.trim() || null,
      certificate_image_url: certificateImageUrl,
      display_order: Number(displayOrder) || 0,
    };

    setIsSaving(true);
    try {
      if (certification) {
        await patchCertification(certification.id, payload);
        notify("Certificación actualizada.");
      } else {
        await createCertification(payload);
        notify("Certificación agregada.");
      }
      onOpenChange(false);
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("No se pudo guardar la certificación.");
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
            EDITOR // CERTIFICATION
          </p>
          <DialogTitle>{isEdit ? "EDITAR CERTIFICACIÓN" : "NUEVA CERTIFICACIÓN"}</DialogTitle>
          <DialogDescription>
            Registra curso, entidad emisora, distinción, enlace verificable y archivos opcionales.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FileUploadField
              id="cert-issuer-logo-upload"
              label="LOGO DE EMISOR"
              folder="logos"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              helperText="MAX 5 MB"
              currentUrl={issuerLogoUrl}
              onUploaded={setIssuerLogoUrl}
              onClear={() => setIssuerLogoUrl(null)}
            />

            <FileUploadField
              id="cert-image-upload"
              label="CAPTURA DEL CERTIFICADO"
              folder="certificates"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              helperText="IMG / PDF"
              currentUrl={certificateImageUrl}
              onUploaded={setCertificateImageUrl}
              onClear={() => setCertificateImageUrl(null)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cert-name">NOMBRE DEL CURSO O CERTIFICACIÓN</Label>
            <Input id="cert-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cert-issuer">ENTIDAD EMISORA</Label>
              <Input id="cert-issuer" value={issuer} onChange={(e) => setIssuer(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cert-date">FECHA DE EMISIÓN</Label>
              <Input
                id="cert-date"
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_110px]">
            <div className="space-y-1.5">
              <Label htmlFor="cert-distinction">DISTINCIÓN / NOTA (OPCIONAL)</Label>
              <Input
                id="cert-distinction"
                value={distinction}
                onChange={(e) => setDistinction(e.target.value)}
                placeholder="Primer Puesto - Nota: 20/20"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cert-order">ORDEN</Label>
              <Input
                id="cert-order"
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cert-url">ENLACE VERIFICABLE (OPCIONAL)</Label>
            <Input
              id="cert-url"
              type="url"
              value={credentialUrl}
              onChange={(e) => setCredentialUrl(e.target.value)}
              placeholder="https://www.coursera.org/account/accomplishments/..."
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
