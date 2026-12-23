"use client";

import { Plus, Trash2 } from "lucide-react";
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
import type { ProfileData, SocialLink } from "@/features/cv/types";
import { ApiError, patchProfile } from "@/lib/api-client";

const profileFormSchema = z.object({
  full_name: z.string().trim().min(1, "El nombre completo es obligatorio."),
  headline: z.string().trim().min(1, "El titular profesional es obligatorio."),
  bio_professional: z.string().trim().min(1, "La bio profesional es obligatoria."),
  availability_label: z.string().trim().min(1, "La etiqueta de disponibilidad es obligatoria."),
  email: z.string().trim().email("Ingresa un correo válido."),
  location: z.string().trim().min(1, "La ubicación es obligatoria."),
});

export interface ProfileEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: ProfileData;
}

export function ProfileEditorModal({ open, onOpenChange, profile }: ProfileEditorModalProps) {
  const router = useRouter();
  const { notify } = useAuthLock();

  const [fullName, setFullName] = useState(profile.full_name);
  const [headline, setHeadline] = useState(profile.headline.es);
  const [bioProfessional, setBioProfessional] = useState(profile.bio_professional.es);
  const [bioPersonal, setBioPersonal] = useState(profile.bio_personal?.es ?? "");
  const [isAvailable, setIsAvailable] = useState(profile.is_available);
  const [availabilityLabel, setAvailabilityLabel] = useState(profile.availability_label.es);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [location, setLocation] = useState(profile.location);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url);
  const [cvPdfUrl, setCvPdfUrl] = useState<string | null>(profile.cv_pdf_url);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(profile.social_links);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function updateSocial(index: number, field: keyof SocialLink, value: string) {
    setSocialLinks((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    );
  }

  function addSocial() {
    setSocialLinks((prev) => [...prev, { platform: "web", label: "", url: "" }]);
  }

  function removeSocial(index: number) {
    setSocialLinks((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = profileFormSchema.safeParse({
      full_name: fullName,
      headline,
      bio_professional: bioProfessional,
      availability_label: availabilityLabel,
      email,
      location,
    });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Revisa los campos obligatorios.");
      return;
    }

    const cleanedSocials = socialLinks
      .map((item) => ({
        platform: item.platform.trim(),
        label: item.label.trim(),
        url: item.url.trim(),
      }))
      .filter((item) => item.platform && item.label && item.url);

    setIsSaving(true);
    try {
      await patchProfile({
        full_name: parsed.data.full_name,
        headline: { es: parsed.data.headline, en: profile.headline.en ?? null },
        bio_professional: {
          es: parsed.data.bio_professional,
          en: profile.bio_professional.en ?? null,
        },
        bio_personal: bioPersonal.trim()
          ? { es: bioPersonal.trim(), en: profile.bio_personal?.en ?? null }
          : null,
        is_available: isAvailable,
        availability_label: {
          es: parsed.data.availability_label,
          en: profile.availability_label.en ?? null,
        },
        email: parsed.data.email,
        phone: phone.trim() || null,
        location: parsed.data.location,
        avatar_url: avatarUrl,
        cv_pdf_url: cvPdfUrl,
        social_links: cleanedSocials,
      });
      onOpenChange(false);
      router.refresh();
      notify("Perfil y archivos actualizados.");
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("No se pudo guardar el perfil.");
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
            EDITOR // PROFILE_AND_ASSETS
          </p>
          <DialogTitle>EDITAR PERFIL Y ARCHIVOS</DialogTitle>
          <DialogDescription>
            Actualiza tu identidad editorial, bio, contacto, foto principal y CV en PDF.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FileUploadField
              id="profile-avatar-upload"
              label="RETRATO / AVATAR"
              folder="avatars"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              helperText="MAX 5 MB"
              currentUrl={avatarUrl}
              onUploaded={setAvatarUrl}
              onClear={() => setAvatarUrl(null)}
            />

            <FileUploadField
              id="profile-cv-pdf-upload"
              label="CV DESCARGABLE (PDF)"
              folder="cv"
              accept="application/pdf"
              helperText="MAX 10 MB"
              currentUrl={cvPdfUrl}
              onUploaded={setCvPdfUrl}
              onClear={() => setCvPdfUrl(null)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="profile-full-name">NOMBRE COMPLETO</Label>
              <Input
                id="profile-full-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-headline">TITULAR PROFESIONAL</Label>
              <Input
                id="profile-headline"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-bio-pro">DOSSIER / SOBRE MÍ</Label>
            <Textarea
              id="profile-bio-pro"
              rows={4}
              value={bioProfessional}
              onChange={(e) => setBioProfessional(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-bio-personal">PÁRRAFO PERSONAL ADICIONAL (OPCIONAL)</Label>
            <Textarea
              id="profile-bio-personal"
              rows={2}
              value={bioPersonal}
              onChange={(e) => setBioPersonal(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="profile-email">CORREO</Label>
              <Input
                id="profile-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-phone">TELÉFONO</Label>
              <Input id="profile-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-location">UBICACIÓN</Label>
              <Input
                id="profile-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>

          <div className="grid items-end gap-4 sm:grid-cols-[1fr_auto]">
            <div className="space-y-1.5">
              <Label htmlFor="profile-availability-label">ETIQUETA DE DISPONIBILIDAD</Label>
              <Input
                id="profile-availability-label"
                value={availabilityLabel}
                onChange={(e) => setAvailabilityLabel(e.target.value)}
              />
            </div>
            <label className="flex h-10 items-center gap-2 rounded-[2px] border border-border-subtle bg-canvas px-3 font-mono text-xs text-ink-primary uppercase cursor-pointer">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="accent-crimson"
              />
              <span>DISPONIBLE</span>
            </label>
          </div>

          <div className="space-y-2.5 border-t border-border-subtle pt-4">
            <div className="flex items-center justify-between">
              <Label>ENLACES SOCIALES</Label>
              <Button type="button" variant="outline" size="sm" onClick={addSocial}>
                <Plus className="h-3.5 w-3.5" />
                <span>AGREGAR ENLACE</span>
              </Button>
            </div>
            <div className="space-y-2">
              {socialLinks.map((link, index) => (
                <div
                  key={`social-${index}`}
                  className="grid gap-2 sm:grid-cols-[110px_1fr_1.2fr_auto]"
                >
                  <Input
                    placeholder="linkedin"
                    value={link.platform}
                    onChange={(e) => updateSocial(index, "platform", e.target.value)}
                  />
                  <Input
                    placeholder="Etiqueta visible"
                    value={link.label}
                    onChange={(e) => updateSocial(index, "label", e.target.value)}
                  />
                  <Input
                    placeholder="https://..."
                    value={link.url}
                    onChange={(e) => updateSocial(index, "url", e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Eliminar enlace"
                    onClick={() => removeSocial(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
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
              {isSaving ? "GUARDANDO..." : "GUARDAR PERFIL"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
