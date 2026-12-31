"use client";

import { Filter } from "lucide-react";

import type { SkillItem } from "@/features/portfolio/types";
import { cn } from "@/lib/utils";

export interface PortfolioTagFilterProps {
  skills: SkillItem[];
  selectedSkill: string | null;
  onSelectSkill: (skillName: string | null) => void;
  totalVisible: number;
}

export function PortfolioTagFilter({
  skills,
  selectedSkill,
  onSelectSkill,
  totalVisible,
}: PortfolioTagFilterProps) {
  return (
    <div className="space-y-3 rounded-[2px] border border-border-subtle bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.12em] text-ink-secondary uppercase">
          <Filter className="h-3.5 w-3.5 text-crimson" strokeWidth={1.75} />
          <span>FILTRAR POR ETIQUETA</span>
        </div>
        <span className="font-mono text-[11px] tracking-[0.1em] text-ink-muted uppercase">
          {`${String(totalVisible).padStart(2, "0")} ${totalVisible === 1 ? "PROYECTO" : "PROYECTOS"}`}
        </span>
      </div>

      <div
        role="group"
        aria-label="Filtro de proyectos por tecnología"
        className="flex flex-wrap gap-1.5"
      >
        <button
          type="button"
          onClick={() => onSelectSkill(null)}
          aria-pressed={selectedSkill === null}
          className={cn(
            "rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium tracking-[0.08em] uppercase transition-colors duration-200 cursor-pointer",
            selectedSkill === null
              ? "border-crimson bg-crimson text-on-crimson"
              : "border-border-subtle bg-surface-muted text-ink-primary hover:border-crimson hover:text-crimson",
          )}
        >
          TODOS
        </button>

        {skills.map((skill) => {
          const isActive =
            selectedSkill !== null && selectedSkill.toLowerCase() === skill.name.toLowerCase();
          return (
            <button
              key={skill.id}
              type="button"
              onClick={() => onSelectSkill(isActive ? null : skill.name)}
              aria-pressed={isActive}
              className={cn(
                "rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium tracking-[0.08em] uppercase transition-colors duration-200 cursor-pointer",
                isActive
                  ? "border-crimson bg-crimson text-on-crimson"
                  : "border-border-subtle bg-surface-muted text-ink-primary hover:border-crimson hover:text-crimson",
              )}
            >
              {skill.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
