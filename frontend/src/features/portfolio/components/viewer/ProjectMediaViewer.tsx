"use client";

import { Images, Play } from "lucide-react";
import { useMemo, useState } from "react";

import { HudFrame } from "@/components/hud";
import { EmptyMediaPlaceholder } from "@/features/portfolio/components/viewer/EmptyMediaPlaceholder";
import {
  MEDIA_VIEWER_REGISTRY,
  type MediaViewerSpec,
} from "@/features/portfolio/components/viewer/media-registry";
import type { MediaItemRead, MediaItemType, SupportedLang } from "@/features/portfolio/types";
import { cn } from "@/lib/utils";

export interface ProjectMediaViewerProps {
  mediaItems: MediaItemRead[];
  projectTitle: string;
  lang: SupportedLang;
}

interface MediaGroup {
  spec: MediaViewerSpec;
  items: MediaItemRead[];
}

function MediaTypeIcon({ type }: { type: MediaItemType }) {
  if (type === "youtube") {
    return <Play className="h-3 w-3" strokeWidth={2} />;
  }
  return <Images className="h-3 w-3" strokeWidth={2} />;
}

export function ProjectMediaViewer({ mediaItems, projectTitle, lang }: ProjectMediaViewerProps) {
  const groups = useMemo<MediaGroup[]>(() => {
    const result: MediaGroup[] = [];
    for (const spec of MEDIA_VIEWER_REGISTRY) {
      const items = mediaItems.filter((item) => item.type === spec.type);
      if (items.length > 0) {
        result.push({ spec, items });
      }
    }
    return result;
  }, [mediaItems]);

  const [selectedType, setSelectedType] = useState<MediaItemType | null>(
    groups[0]?.spec.type ?? null,
  );

  const activeGroup = groups.find((group) => group.spec.type === selectedType) ?? groups[0] ?? null;

  return (
    <HudFrame className="p-3.5 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
        <span className="font-mono text-[11px] font-medium tracking-[0.12em] text-ink-muted uppercase">
          {activeGroup ? activeGroup.spec.headerTag : "MEDIA // VISUAL_ARCHIVE"}
        </span>

        {groups.length > 1 ? (
          <div
            role="tablist"
            aria-label={`Selector de vista para ${projectTitle}`}
            className="inline-flex items-center gap-1"
          >
            {groups.map((group) => {
              const isSelected = activeGroup?.spec.type === group.spec.type;
              const countSuffix = group.items.length > 1 ? ` (${group.items.length})` : "";
              return (
                <button
                  key={group.spec.type}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedType(group.spec.type)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.1em] uppercase transition-colors duration-200 cursor-pointer",
                    isSelected
                      ? "border-crimson bg-crimson text-on-crimson"
                      : "border-border-subtle bg-canvas text-ink-secondary hover:border-crimson hover:text-crimson",
                  )}
                >
                  <MediaTypeIcon type={group.spec.type} />
                  <span>{`${group.spec.tabLabel}${countSuffix}`}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {activeGroup ? (
        activeGroup.spec.render({
          items: activeGroup.items,
          projectTitle,
          lang,
        })
      ) : (
        <EmptyMediaPlaceholder projectTitle={projectTitle} />
      )}
    </HudFrame>
  );
}
