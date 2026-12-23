import Image from "next/image";

import { SectionHeader, TechTag, TimelineItem } from "@/components/hud";
import {
  ExperienceAddTrigger,
  ExperienceItemControls,
} from "@/features/cv/components/editor/CVAdminControls";
import { formatExperiencePeriod, getInitialsMonogram } from "@/features/cv/service";
import type { ExperienceItem, SupportedLang } from "@/features/cv/types";
import { getLocalizedText } from "@/lib/i18n";

export interface ExperienceSectionProps {
  experiences: ExperienceItem[];
  lang: SupportedLang;
}

export function ExperienceSection({ experiences, lang }: ExperienceSectionProps) {
  return (
    <section aria-labelledby="section-experience" className="space-y-6">
      <div id="section-experience">
        <SectionHeader
          index="02"
          title="EXPERIENCIA PROFESIONAL"
          action={<ExperienceAddTrigger />}
        />
      </div>

      {experiences.length === 0 ? (
        <p className="rounded-[2px] border border-border-subtle bg-surface p-5 font-mono text-xs text-ink-muted uppercase">
          Sin registros de experiencia profesional.
        </p>
      ) : (
        <div>
          {experiences.map((exp, index) => {
            const roleText = getLocalizedText(exp.role, lang);
            const period = formatExperiencePeriod(
              exp.start_date,
              exp.end_date,
              exp.is_current,
              lang,
            );

            return (
              <TimelineItem
                key={exp.id}
                title={exp.company}
                subtitle={roleText}
                period={period}
                location={exp.location}
                isLast={index === experiences.length - 1}
                actions={<ExperienceItemControls experience={exp} />}
                footer={exp.skills.map((skill) => (
                  <TechTag key={skill.id}>{skill.name}</TechTag>
                ))}
              >
                <div className="flex items-start gap-4">
                  <div className="hidden shrink-0 sm:block">
                    {exp.company_logo_url ? (
                      <div className="relative h-10 w-10 overflow-hidden rounded-[2px] border border-border-subtle bg-canvas">
                        <Image
                          src={exp.company_logo_url}
                          alt={`Logo de ${exp.company}`}
                          fill
                          sizes="40px"
                          className="object-contain p-1"
                        />
                      </div>
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-[2px] border border-border-subtle bg-surface-muted font-mono text-xs font-semibold tracking-[0.08em] text-crimson">
                        {getInitialsMonogram(exp.company)}
                      </div>
                    )}
                  </div>

                  <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-ink-secondary">
                    {exp.achievements.map((achievement, achIndex) => (
                      <li key={`${exp.id}-ach-${achIndex}`}>
                        {getLocalizedText(achievement, lang)}
                      </li>
                    ))}
                  </ul>
                </div>
              </TimelineItem>
            );
          })}
        </div>
      )}
    </section>
  );
}
