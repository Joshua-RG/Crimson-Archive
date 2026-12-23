"use client";

import { FileText, Loader2, Trash2, Upload } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type ChangeEvent } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ApiError, uploadMediaFile, type MediaFolder } from "@/lib/api-client";

export interface FileUploadFieldProps {
  id: string;
  label: string;
  folder: MediaFolder;
  accept: string;
  helperText?: string;
  currentUrl: string | null;
  onUploaded: (url: string) => void;
  onClear: () => void;
}

export function FileUploadField({
  id,
  label,
  folder,
  accept,
  helperText,
  currentUrl,
  onUploaded,
  onClear,
}: FileUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const isPdf = folder === "cv" || (currentUrl?.toLowerCase().endsWith(".pdf") ?? false);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setUploadError(null);
    setIsUploading(true);
    try {
      const response = await uploadMediaFile(file, folder);
      onUploaded(response.url);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setUploadError(err.message);
      } else {
        setUploadError("No se pudo subir el archivo.");
      }
    } finally {
      setIsUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  return (
    <div className="space-y-2 rounded-[2px] border border-border-subtle bg-canvas/60 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {helperText ? (
          <span className="font-mono text-[10px] tracking-[0.06em] text-ink-muted uppercase">
            {helperText}
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {currentUrl ? (
          isPdf ? (
            <a
              href={currentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-[2px] border border-border-subtle bg-surface px-3 py-1.5 font-mono text-xs text-crimson hover:border-crimson"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>VER PDF ACTUAL</span>
            </a>
          ) : (
            <div className="relative h-14 w-14 overflow-hidden rounded-[2px] border border-border-subtle bg-surface">
              <Image
                src={currentUrl}
                alt={label}
                fill
                sizes="56px"
                className="object-contain p-1"
              />
            </div>
          )
        ) : (
          <span className="font-mono text-[11px] text-ink-muted uppercase">Sin archivo</span>
        )}

        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          className="sr-only"
        />

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
          >
            {isUploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            <span>{isUploading ? "SUBIENDO..." : currentUrl ? "REEMPLAZAR" : "SUBIR"}</span>
          </Button>

          {currentUrl ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isUploading}
              onClick={onClear}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>QUITAR</span>
            </Button>
          ) : null}
        </div>
      </div>

      {uploadError ? (
        <p role="alert" className="font-mono text-[11px] text-crimson">
          {uploadError}
        </p>
      ) : null}
    </div>
  );
}
