"use client";

import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import type { MediaItemRead, SupportedLang } from "@/features/portfolio/types";
import { getLocalizedText } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export interface ImageCarouselRendererProps {
  items: MediaItemRead[];
  projectTitle: string;
  lang: SupportedLang;
}

export function ImageCarouselRenderer({ items, projectTitle, lang }: ImageCarouselRendererProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = activeIndex < items.length ? activeIndex : 0;
  const current = items[safeIndex];

  if (!current) {
    return null;
  }

  const captionText = getLocalizedText(current.caption, lang);
  const hasMultiple = items.length > 1;

  function goPrev() {
    setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
  }

  function goNext() {
    setActiveIndex((prev) => (prev + 1) % items.length);
  }

  return (
    <div className="space-y-2.5">
      <div className="group relative aspect-video w-full overflow-hidden rounded-[2px] border border-border-subtle bg-surface-muted/70">
        <Image
          key={current.id || current.url}
          src={current.url}
          alt={captionText || `${projectTitle} captura ${safeIndex + 1}`}
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-contain p-1.5"
        />

        {hasMultiple ? (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Captura anterior"
              className="absolute top-1/2 left-2.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[2px] border border-border-strong bg-surface/90 text-ink-primary transition-colors duration-200 hover:border-crimson hover:text-crimson cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Siguiente captura"
              className="absolute top-1/2 right-2.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[2px] border border-border-strong bg-surface/90 text-ink-primary transition-colors duration-200 hover:border-crimson hover:text-crimson cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        ) : null}

        <a
          href={current.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Abrir imagen en tamaño completo"
          title="Ver tamaño completo"
          className="absolute right-2.5 bottom-2.5 inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-border-strong bg-surface/90 text-ink-secondary transition-colors duration-200 hover:border-crimson hover:text-crimson"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 flex-1 truncate font-mono text-[11px] tracking-[0.06em] text-ink-secondary">
          {captionText || `CAPTURA ${String(safeIndex + 1).padStart(2, "0")}`}
        </p>

        {hasMultiple ? (
          <div className="flex shrink-0 items-center gap-2">
            <div
              className="flex items-center gap-1"
              role="tablist"
              aria-label="Selector de captura"
            >
              {items.map((item, index) => {
                const isSelected = index === safeIndex;
                return (
                  <button
                    key={item.id || `slide-${index}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-label={`Ver captura ${index + 1}`}
                    onClick={() => setActiveIndex(index)}
                    className={cn(
                      "h-1.5 rounded-[1px] transition-all duration-200 cursor-pointer",
                      isSelected ? "w-5 bg-crimson" : "w-2.5 bg-border-strong hover:bg-crimson/60",
                    )}
                  />
                );
              })}
            </div>
            <span className="font-mono text-[11px] text-ink-muted">
              {`${String(safeIndex + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
