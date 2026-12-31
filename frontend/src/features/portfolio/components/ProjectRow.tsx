"use client";

import { ArrowUpRight, Github, Star } from "lucide-react";
import type { ReactNode } from "react";

import { TechTag } from "@/components/hud";
import { Button } from "@/components/ui/button";
import { ProjectMediaViewer } from "@/features/portfolio/components/viewer/ProjectMediaViewer";
import { formatProjectIndex } from "@/features/portfolio/service";
import type { ProjectItem, SupportedLang } from "@/features/portfolio/types";
import { getLocalizedText } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export interface ProjectRowProps {
  project: ProjectItem;
  index: number;
  lang: SupportedLang;
  selectedSkill: string | null;
  onSelectSkill: (skillName: string) => void;
  actions?: ReactNode;
}

export function ProjectRow({
  project,
  index,
  lang,
  selectedSkill,
  onSelectSkill,
  actions,
}: ProjectRowProps) {
  const isReversed = index % 2 === 1;
  const projectNumber = formatProjectIndex(index);
  const titleText = getLocalizedText(project.title, lang);
  const subtitleText = getLocalizedText(project.subtitle, lang);
  const descriptionText = getLocalizedText(project.description, lang);

  return (
    <article
      id={project.slug}
      className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2 lg:gap-10"
    >
      <div className={cn("order-1", isReversed ? "lg:order-1" : "lg:order-2")}>
        <ProjectMediaViewer mediaItems={project.media_items} projectTitle={titleText} lang={lang} />
      </div>

      <div className={cn("order-2 space-y-5", isReversed ? "lg:order-2" : "lg:order-1")}>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-sm font-semibold tracking-[0.15em] text-crimson uppercase">
                {`${projectNumber} //`}
              </span>
              {project.is_featured ? (
                <TechTag variant="solid">
                  <Star className="h-3 w-3" />
                  <span>DESTACADO</span>
                </TechTag>
              ) : null}
            </div>
            {actions ? <div className="shrink-0">{actions}</div> : null}
          </div>

          <h2 className="font-display text-2xl font-bold leading-tight tracking-wide text-ink-primary uppercase sm:text-3xl">
            {titleText}
          </h2>

          <p className="font-mono text-xs font-medium tracking-[0.1em] text-ink-secondary uppercase">
            {subtitleText}
          </p>
        </div>

        <p className="text-[15px] leading-[1.7] text-ink-primary">{descriptionText}</p>

        {project.highlights.length > 0 ? (
          <ul className="space-y-2 border-l-2 border-crimson-border pl-4 text-sm leading-relaxed text-ink-secondary">
            {project.highlights.map((highlight, idx) => (
              <li key={`${project.id}-hl-${idx}`}>{getLocalizedText(highlight, lang)}</li>
            ))}
          </ul>
        ) : null}

        {project.skills.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {project.skills.map((skill) => {
              const isSelected =
                selectedSkill !== null && selectedSkill.toLowerCase() === skill.name.toLowerCase();
              return (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => onSelectSkill(skill.name)}
                  title={`Filtrar por ${skill.name}`}
                  className="cursor-pointer"
                >
                  <TechTag variant={isSelected ? "solid" : "default"}>{skill.name}</TechTag>
                </button>
              );
            })}
          </div>
        ) : null}

        {project.github_url ? (
          <div className="pt-1">
            <Button variant="outline" size="sm" asChild>
              <a href={project.github_url} target="_blank" rel="noopener noreferrer">
                <Github className="h-3.5 w-3.5" />
                <span>VER EN GITHUB</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </Button>
          </div>
        ) : null}
      </div>
    </article>
  );
}
