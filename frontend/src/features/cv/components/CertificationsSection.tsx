import { ArrowUpRight, Award } from "lucide-react";

import { SectionHeader, TechTag } from "@/components/hud";
import { formatMonthYear } from "@/features/cv/service";
import type { CertificationItem, SupportedLang } from "@/features/cv/types";
import { getLocalizedText } from "@/lib/i18n";

export interface CertificationsSectionProps {
  certifications: CertificationItem[];
  lang: SupportedLang;
}

export function CertificationsSection({ certifications, lang }: CertificationsSectionProps) {
  return (
    <section aria-labelledby="section-certifications" className="space-y-6">
      <div id="section-certifications">
        <SectionHeader index="04" title="CERTIFICACIONES" />
      </div>

      {certifications.length === 0 ? (
        <p className="rounded-[2px] border border-border-subtle bg-surface p-5 font-mono text-xs text-ink-muted uppercase">
          Sin certificaciones registradas.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {certifications.map((cert) => {
            const nameText = getLocalizedText(cert.name, lang);
            const distinctionText = getLocalizedText(cert.distinction, lang);
            const issued = formatMonthYear(cert.issue_date, lang);

            const cardBody = (
              <div className="flex h-full flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    {distinctionText ? (
                      <TechTag variant="solid" className="max-w-full">
                        <Award className="h-3 w-3 shrink-0" />
                        <span className="truncate">{distinctionText}</span>
                      </TechTag>
                    ) : (
                      <TechTag variant="highlight">{issued}</TechTag>
                    )}

                    {cert.credential_url ? (
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-crimson transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    ) : null}
                  </div>

                  <h3 className="font-sans text-[15px] font-semibold leading-snug text-ink-primary">
                    {nameText}
                  </h3>
                </div>

                <div className="flex items-end justify-between gap-2 border-t border-border-subtle pt-3">
                  <p className="text-xs leading-snug text-ink-secondary">{cert.issuer}</p>
                  {distinctionText ? (
                    <span className="shrink-0 font-mono text-[11px] tracking-[0.06em] text-ink-muted uppercase">
                      {issued}
                    </span>
                  ) : null}
                </div>
              </div>
            );

            if (cert.credential_url) {
              return (
                <a
                  key={cert.id}
                  href={cert.credential_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block rounded-[2px] border border-border-subtle bg-surface p-5 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-crimson"
                >
                  {cardBody}
                </a>
              );
            }

            return (
              <article
                key={cert.id}
                className="rounded-[2px] border border-border-subtle bg-surface p-5 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-crimson"
              >
                {cardBody}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
