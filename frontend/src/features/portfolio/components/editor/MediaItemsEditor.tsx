"use client";

import { ArrowDown, ArrowUp, ImagePlus, Loader2, Play, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type ChangeEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MediaItemType } from "@/features/portfolio/types";
import { ApiError, uploadMediaFile } from "@/lib/api-client";

export interface MediaItemDraft {
  id: string;
  type: MediaItemType;
  url: string;
  captionEs: string;
}

export interface MediaItemsEditorProps {
  items: MediaItemDraft[];
  onChange: (items: MediaItemDraft[]) => void;
}

const YOUTUBE_URL_REGEX =
  /^https?:\/\/(?:(?:www|m)\.)?(?:youtube\.com\/(?:watch\?[^\s]*v=[A-Za-z0-9_-]{11}|(?:embed|shorts|live)\/[A-Za-z0-9_-]{11})|youtu\.be\/[A-Za-z0-9_-]{11}|youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11})/i;

function createDraftId(): string {
  return `media-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function MediaItemsEditor({ items, onChange }: MediaItemsEditorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [youtubeCaption, setYoutubeCaption] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  function handleAddYouTube() {
    setMediaError(null);
    const trimmed = youtubeUrl.trim();
    if (!trimmed) {
      setMediaError("Ingresa un enlace de YouTube antes de agregar.");
      return;
    }
    if (!YOUTUBE_URL_REGEX.test(trimmed)) {
      setMediaError("Enlace de YouTube no válido (usa youtube.com/watch?v=... o youtu.be/...).");
      return;
    }
    onChange([
      ...items,
      {
        id: createDraftId(),
        type: "youtube",
        url: trimmed,
        captionEs: youtubeCaption.trim(),
      },
    ]);
    setYoutubeUrl("");
    setYoutubeCaption("");
  }

  async function handleImageFilesChange(event: ChangeEvent<HTMLInputElement>) {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) {
      return;
    }
    setMediaError(null);
    setIsUploading(true);
    const uploadedDrafts: MediaItemDraft[] = [];

    try {
      for (const file of Array.from(fileList)) {
        const res = await uploadMediaFile(file, "projects");
        uploadedDrafts.push({
          id: createDraftId(),
          type: "image",
          url: res.url,
          captionEs: "",
        });
      }
      if (uploadedDrafts.length > 0) {
        onChange([...items, ...uploadedDrafts]);
      }
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setMediaError(err.message);
      } else {
        setMediaError("No se pudo subir una o más imágenes a MinIO.");
      }
      if (uploadedDrafts.length > 0) {
        onChange([...items, ...uploadedDrafts]);
      }
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function moveItem(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) {
      return;
    }
    const next = [...items];
    const current = next[index];
    const swapped = next[targetIndex];
    if (!current || !swapped) {
      return;
    }
    next[index] = swapped;
    next[targetIndex] = current;
    onChange(next);
  }

  function updateCaption(index: number, captionEs: string) {
    onChange(items.map((item, idx) => (idx === index ? { ...item, captionEs } : item)));
  }

  function removeItem(index: number) {
    onChange(items.filter((_, idx) => idx !== index));
  }

  return (
    <div className="space-y-3 border-t border-border-subtle pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label>VISOR MULTIMEDIA (YOUTUBE + GALERÍA MINIO)</Label>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={handleImageFilesChange}
            className="sr-only"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {isUploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ImagePlus className="h-3.5 w-3.5" />
            )}
            <span>{isUploading ? "SUBIENDO..." : "SUBIR CAPTURAS"}</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-2 rounded-[2px] border border-border-subtle bg-canvas/60 p-3 sm:grid-cols-[1.2fr_1fr_auto]">
        <Input
          placeholder="https://www.youtube.com/watch?v=..."
          value={youtubeUrl}
          onChange={(e) => setYoutubeUrl(e.target.value)}
        />
        <Input
          placeholder="Pie de video (opcional)"
          value={youtubeCaption}
          onChange={(e) => setYoutubeCaption(e.target.value)}
        />
        <Button type="button" variant="outline" size="sm" onClick={handleAddYouTube}>
          <Plus className="h-3.5 w-3.5" />
          <span>VIDEO</span>
        </Button>
      </div>

      {mediaError ? (
        <p role="alert" className="font-mono text-[11px] text-crimson">
          {mediaError}
        </p>
      ) : null}

      {items.length === 0 ? (
        <p className="rounded-[2px] border border-dashed border-border-subtle p-3 font-mono text-[11px] text-ink-muted uppercase">
          Sin recursos multimedia todavía. Agrega un enlace de YouTube o sube capturas para activar
          el minicarrusel.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="flex flex-col gap-2.5 rounded-[2px] border border-border-subtle bg-canvas p-2.5 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-2.5">
                {item.type === "image" ? (
                  <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-[2px] border border-border-subtle bg-surface">
                    <Image
                      src={item.url}
                      alt={item.captionEs || `Captura ${index + 1}`}
                      fill
                      sizes="64px"
                      className="object-contain p-0.5"
                    />
                  </div>
                ) : (
                  <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-[2px] border border-crimson-border bg-crimson-soft text-crimson">
                    <Play className="h-4 w-4" />
                  </div>
                )}

                <div className="min-w-0 sm:hidden">
                  <span className="font-mono text-[10px] font-semibold tracking-[0.1em] text-crimson uppercase">
                    {item.type === "youtube" ? "VIDEO YOUTUBE" : "CAPTURA MINIO"}
                  </span>
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="hidden items-center gap-2 sm:flex">
                  <span className="font-mono text-[10px] font-semibold tracking-[0.1em] text-crimson uppercase">
                    {item.type === "youtube" ? "VIDEO YOUTUBE" : "CAPTURA MINIO"}
                  </span>
                  <span className="truncate font-mono text-[10px] text-ink-muted">{item.url}</span>
                </div>
                <Input
                  value={item.captionEs}
                  onChange={(e) => updateCaption(index, e.target.value)}
                  placeholder="Pie de foto o descripción corta (opcional)"
                  className="h-8 text-xs"
                />
              </div>

              <div className="flex shrink-0 items-center justify-end gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={index === 0}
                  aria-label="Subir elemento"
                  onClick={() => moveItem(index, -1)}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={index === items.length - 1}
                  aria-label="Bajar elemento"
                  onClick={() => moveItem(index, 1)}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Eliminar elemento multimedia"
                  onClick={() => removeItem(index)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
