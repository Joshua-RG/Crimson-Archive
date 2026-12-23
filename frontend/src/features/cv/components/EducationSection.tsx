import { GraduationCap } from "lucide-react";
import Image from "next/image";

import { HudFrame, SectionHeader } from "@/components/hud";
import {
  EducationAddTrigger,
  EducationItemControls,
} from "@/features/cv/components/editor/CVAdminControls";
import { formatYearRange } from "@/features/cv/service";
import type { EducationItem, SupportedLang } from "@/features/cv/types";
import { getLocalizedText } from "@/lib/i18n";

export interface EducationSectionProps {
  educations: EducationItem[];
  lang: SupportedLang;
}

export function EducationSection({ educations, lang }: EducationSectionProps) {
  return (
    <section aria-labelledby="section-education" className="space-y-6">
      <div id="section-education">
        <SectionHeader index="03" title="EDUCACIÓN" action={<EducationAddTrigger />} />
      </div>

      {educations.length === 0 ? (
        <p className="rounded-[2px] border border-border-subtle bg-surface p-5 font-mono text-xs text-ink-muted uppercase">
          Sin registros de educación.
        </p>
      ) : (
        <div className="space-y-4">
          {educations.map((edu) => {
            const degreeText = getLocalizedText(edu.degree, lang);
            const descriptionText = getLocalizedText(edu.description, lang);
            const period = formatYearRange(edu.start_date, edu.end_date, lang);

            return (
              <HudFrame key={edu.id} interactive className="p-5 md:p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="flex items-start gap-4">
                    {edu.institution_logo_url ? (
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[2px] border border-border-subtle bg-canvas">
                        <Image
                          src={edu.institution_logo_url}
                          alt={`Logo de ${edu.institution}`}
                          fill
                          sizes="44px"
                          className="object-contain p-1"
                        />
                      </div>
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] border border-crimson-border bg-crimson-soft text-crimson">
                        <GraduationCap className="h-5 w-5" strokeWidth={1.75} />
                      </div>
                    )}

                    <div>
                      <h3 className="font-sans text-base font-semibold leading-snug text-ink-primary sm:text-lg">
                        {edu.institution}
                      </h3>
                      <p className="mt-0.5 text-[15px] text-ink-secondary">{degreeText}</p>
                      {descriptionText ? (
                        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                          {descriptionText}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                    <p className="font-mono text-xs tracking-[0.08em] text-ink-secondary uppercase">
                      {period}
                      {edu.location ? ` | ${edu.location}` : ""}
                    </p>
                    <EducationItemControls education={edu} />
                  </div>
                </div>
              </HudFrame>
            );
          })}
        </div>
      )}
    </section>
  );
}
