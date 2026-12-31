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
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuthLock } from "@/features/auth-lock";
import {
  MediaItemsEditor,
  type MediaItemDraft,
} from "@/features/portfolio/components/editor/MediaItemsEditor";
import type { ProjectItem, SkillItem } from "@/features/portfolio/types";
import {
  ApiError,
  createProject,
  createSkill,
  fetchAllSkills,
  patchProject,
  type SkillCategory,
} from "@/lib/api-client";

const projectSchema = z.object({
  title: z.string().trim().min(1, "El título del proyecto es obligatorio."),
  subtitle: z.string().trim().min(1, "El subtítulo es obligatorio."),
  description: z.string().trim().min(1, "La descripción es obligatoria."),
  github_url: z
    .string()
    .trim()
    .refine(
      (val) => val.length === 0 || val.startsWith("http://") || val.startsWith("https://"),
      "El enlace de GitHub debe iniciar con http:// o https://.",
    ),
});

export interface ProjectEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: ProjectItem;
}

export function ProjectEditorModal({ open, onOpenChange, project }: ProjectEditorModalProps) {
  const router = useRouter();
  const { notify } = useAuthLock();
  const isEdit = Boolean(project);

  const [title, setTitle] = useState(project?.title.es ?? "");
  const [subtitle, setSubtitle] = useState(project?.subtitle.es ?? "");
  const [slug, setSlug] = useState(project?.slug ?? "");
  const [description, setDescription] = useState(project?.description.es ?? "");
  const [githubUrl, setGithubUrl] = useState(project?.github_url ?? "");
  const [isFeatured, setIsFeatured] = useState(project?.is_featured ?? false);
  const [displayOrder, setDisplayOrder] = useState(String(project?.display_order ?? 1));
  const [highlights, setHighlights] = useState<string[]>(
    project?.highlights.map((item) => item.es) ?? [""],
  );
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>(
    project?.skills.map((skill) => skill.id) ?? [],
  );
  const [mediaItems, setMediaItems] = useState<MediaItemDraft[]>(
    project?.media_items.map((item) => ({
      id: item.id,
      type: item.type,
      url: item.url,
      captionEs: item.caption?.es ?? "",
    })) ?? [],
  );

  const [availableSkills, setAvailableSkills] = useState<SkillItem[]>([]);
  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillCategory, setNewSkillCategory] = useState<SkillCategory>("framework");
  const [isCreatingSkill, setIsCreatingSkill] = useState(false);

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

  async function handleQuickCreateSkill() {
    const cleanName = newSkillName.trim();
    if (!cleanName) {
      return;
    }
    setErrorMessage(null);
    setIsCreatingSkill(true);
    try {
      const created = await createSkill({
        name: cleanName,
        category: newSkillCategory,
        display_order: availableSkills.length + 1,
        extra_metadata: { project_tag_only: true },
      });
      setAvailableSkills((prev) => [...prev, created]);
      setSelectedSkillIds((prev) => [...prev, created.id]);
      setNewSkillName("");
      notify(`Etiqueta "${created.name}" creada.`);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("No se pudo crear la nueva etiqueta.");
      }
    } finally {
      setIsCreatingSkill(false);
    }
  }

  function updateHighlight(index: number, value: string) {
    setHighlights((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = projectSchema.safeParse({
      title,
      subtitle,
      description,
      github_url: githubUrl,
    });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Revisa los campos obligatorios.");
      return;
    }

    const payload = {
      slug: slug.trim() || undefined,
      title: { es: parsed.data.title, en: project?.title.en ?? null },
      subtitle: { es: parsed.data.subtitle, en: project?.subtitle.en ?? null },
      description: { es: parsed.data.description, en: project?.description.en ?? null },
      highlights: highlights
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
        .map((es) => ({ es })),
      github_url: parsed.data.github_url || null,
      media_items: mediaItems.map((item, index) => ({
        id: item.id,
        type: item.type,
        url: item.url,
        caption: item.captionEs.trim() ? { es: item.captionEs.trim() } : null,
        order: index + 1,
        metadata: {},
      })),
      skill_ids: selectedSkillIds,
      is_featured: isFeatured,
      display_order: Number(displayOrder) || 0,
    };

    setIsSaving(true);
    try {
      if (project) {
        await patchProject(project.id, payload);
        notify("Proyecto actualizado.");
      } else {
        await createProject(payload);
        notify("Proyecto agregado al portfolio.");
      }
      onOpenChange(false);
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("No se pudo guardar el proyecto.");
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-crimson uppercase">
            EDITOR // PORTFOLIO_PROJECT
          </p>
          <DialogTitle>{isEdit ? "EDITAR PROYECTO" : "NUEVO PROYECTO"}</DialogTitle>
          <DialogDescription>
            Configura descripción, logros técnicos, enlace de GitHub, etiquetas y recursos
            multimedia (YouTube + galería MinIO).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="project-title">TÍTULO</Label>
              <Input id="project-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="project-slug">SLUG (OPCIONAL)</Label>
              <Input
                id="project-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generado-del-titulo"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-subtitle">SUBTÍTULO</Label>
            <Input
              id="project-subtitle"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-description">DESCRIPCIÓN</Label>
            <Textarea
              id="project-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid items-end gap-4 sm:grid-cols-[1fr_110px_auto]">
            <div className="space-y-1.5">
              <Label htmlFor="project-github">ENLACE DE GITHUB (OPCIONAL)</Label>
              <Input
                id="project-github"
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/usuario/repositorio"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="project-order">ORDEN</Label>
              <Input
                id="project-order"
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
              />
            </div>
            <label className="flex h-10 items-center gap-2 rounded-[2px] border border-border-subtle bg-canvas px-3 font-mono text-xs text-ink-primary uppercase cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="accent-crimson"
              />
              <span>DESTACADO</span>
            </label>
          </div>

          <div className="space-y-2 border-t border-border-subtle pt-3">
            <div className="flex items-center justify-between">
              <Label>LOGROS / HIGHLIGHTS TÉCNICOS</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setHighlights((prev) => [...prev, ""])}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>AGREGAR LOGRO</span>
              </Button>
            </div>
            <div className="space-y-2">
              {highlights.map((item, idx) => (
                <div key={`hl-${idx}`} className="flex items-center gap-2">
                  <Input
                    value={item}
                    onChange={(e) => updateHighlight(idx, e.target.value)}
                    placeholder="Métrica, arquitectura o logro clave..."
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Eliminar logro"
                    onClick={() => setHighlights((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 border-t border-border-subtle pt-3">
            <Label>ETIQUETAS TECNOLÓGICAS</Label>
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

            <div className="grid gap-2 sm:grid-cols-[1fr_160px_auto]">
              <Input
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                placeholder="Crear nueva etiqueta (ej. Redis, LangChain)..."
              />
              <Select
                value={newSkillCategory}
                onChange={(e) => setNewSkillCategory(e.target.value as SkillCategory)}
              >
                <option value="language">Lenguaje</option>
                <option value="framework">Framework / Lib</option>
                <option value="database">Base de Datos</option>
                <option value="tool_cloud">Herramienta / Cloud</option>
              </Select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isCreatingSkill || !newSkillName.trim()}
                onClick={handleQuickCreateSkill}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isCreatingSkill ? "..." : "ETIQUETA"}</span>
              </Button>
            </div>
          </div>

          <MediaItemsEditor items={mediaItems} onChange={setMediaItems} />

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
              {isSaving ? "GUARDANDO..." : "GUARDAR PROYECTO"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
