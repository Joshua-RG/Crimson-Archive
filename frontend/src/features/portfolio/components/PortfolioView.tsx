"use client";

import { Fragment, useMemo, useState, type ReactNode } from "react";

import { BrushDivider, HudFrame } from "@/components/hud";
import { Button } from "@/components/ui/button";
import { PortfolioTagFilter } from "@/features/portfolio/components/PortfolioTagFilter";
import { ProjectRow } from "@/features/portfolio/components/ProjectRow";
import {
  PortfolioAddTrigger,
  ProjectItemControls,
} from "@/features/portfolio/components/editor/PortfolioAdminControls";
import type { PortfolioAggregate, ProjectItem, SupportedLang } from "@/features/portfolio/types";

export interface PortfolioViewProps {
  portfolio: PortfolioAggregate;
  lang: SupportedLang;
  initialSkill?: string | null;
  headerAction?: ReactNode;
  renderProjectActions?: (project: ProjectItem) => ReactNode;
}

export function PortfolioView({
  portfolio,
  lang,
  initialSkill = null,
  headerAction,
  renderProjectActions,
}: PortfolioViewProps) {
  const [selectedSkill, setSelectedSkill] = useState<string | null>(initialSkill);

  const visibleProjects = useMemo(() => {
    if (!selectedSkill) {
      return portfolio.projects;
    }
    const target = selectedSkill.toLowerCase();
    return portfolio.projects.filter((project) =>
      project.skills.some((skill) => skill.name.toLowerCase() === target),
    );
  }, [portfolio.projects, selectedSkill]);

  function handleTagToggle(skillName: string) {
    setSelectedSkill((prev) =>
      prev && prev.toLowerCase() === skillName.toLowerCase() ? null : skillName,
    );
  }

  return (
    <div className="space-y-12 md:space-y-16">
      <section aria-label="Cabecera del Portfolio" className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2.5">
            <p className="font-mono text-xs font-semibold tracking-[0.15em] text-crimson uppercase">
              SYSTEM ARCHIVE // PORTFOLIO
            </p>
            <h1 className="font-display text-3xl font-bold leading-[1.08] tracking-wide text-ink-primary uppercase sm:text-4xl md:text-5xl">
              <span className="text-crimson">P</span>ROYECTOS{" "}
              <span className="text-crimson">S</span>ELECCIONADOS
            </h1>
            <p className="max-w-2xl text-[15px] leading-relaxed text-ink-secondary">
              Sistemas construidos de principio a fin combinando ingeniería backend, visión por
              computadora, audio en tiempo real y arquitecturas limpias.
            </p>
          </div>
          <div className="shrink-0">{headerAction ?? <PortfolioAddTrigger />}</div>
        </div>

        <BrushDivider />

        {portfolio.available_skills.length > 0 ? (
          <PortfolioTagFilter
            skills={portfolio.available_skills}
            selectedSkill={selectedSkill}
            onSelectSkill={setSelectedSkill}
            totalVisible={visibleProjects.length}
          />
        ) : null}
      </section>

      {visibleProjects.length === 0 ? (
        <HudFrame className="p-8 text-center">
          <p className="font-mono text-xs tracking-[0.12em] text-ink-secondary uppercase">
            {selectedSkill
              ? `No hay proyectos vinculados a la etiqueta "${selectedSkill}".`
              : "Aún no hay proyectos registrados en el archivo."}
          </p>
          {selectedSkill ? (
            <div className="mt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedSkill(null)}
              >
                LIMPIAR FILTRO
              </Button>
            </div>
          ) : null}
        </HudFrame>
      ) : (
        <section aria-label="Lista de proyectos" className="space-y-14 md:space-y-20">
          {visibleProjects.map((project, index) => (
            <Fragment key={project.id}>
              {index > 0 ? <BrushDivider weight="thin" /> : null}
              <ProjectRow
                project={project}
                index={index}
                lang={lang}
                selectedSkill={selectedSkill}
                onSelectSkill={handleTagToggle}
                actions={
                  renderProjectActions ? (
                    renderProjectActions(project)
                  ) : (
                    <ProjectItemControls project={project} />
                  )
                }
              />
            </Fragment>
          ))}
        </section>
      )}
    </div>
  );
}
