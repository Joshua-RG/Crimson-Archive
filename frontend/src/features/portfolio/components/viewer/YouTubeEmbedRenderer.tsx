"use client";

import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { useState } from "react";

import type { MediaItemRead, SupportedLang } from "@/features/portfolio/types";
import { getLocalizedText } from "@/lib/i18n";

export interface YouTubeEmbedRendererProps {
  items: MediaItemRead[];
  projectTitle: string;
  lang: SupportedLang;
}

export function YouTubeEmbedRenderer({ items, projectTitle, lang }: YouTubeEmbedRendererProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = activeIndex < items.length ? activeIndex : 0;
  const current = items[safeIndex];

  if (!current) {
    return null;
  }

  const embedSrc = current.embed_url ?? current.url;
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
      <div className="relative aspect-video w-full overflow-hidden rounded-[2px] border border-border-subtle bg-ink-primary">
        <iframe
          key={current.id || embedSrc}
          src={embedSrc}
          title={captionText || `${projectTitle} video demo`}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          loading="lazy"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 flex-1 truncate font-mono text-[11px] tracking-[0.06em] text-ink-secondary">
          {captionText || "DEMOSTRACIÓN EN VIDEO"}
        </p>

        <div className="flex shrink-0 items-center gap-2">
          {hasMultiple ? (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Video anterior"
                className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] border border-border-subtle bg-canvas text-ink-primary transition-colors hover:border-crimson hover:text-crimson cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-1 font-mono text-[11px] text-ink-muted">
                {`${String(safeIndex + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`}
              </span>
              <button
                type="button"
                onClick={goNext}
                aria-label="Siguiente video"
                className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] border border-border-subtle bg-canvas text-ink-primary transition-colors hover:border-crimson hover:text-crimson cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}

          <a
            href={current.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Abrir video en YouTube"
            title="Abrir en YouTube"
            className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] border border-border-subtle bg-canvas text-ink-muted transition-colors hover:border-crimson hover:text-crimson"
          >
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
