import { ArrowUpRight, Award, FileImage } from "lucide-react";
import Image from "next/image";

import { SectionHeader, TechTag } from "@/components/hud";
import {
  CertificationAddTrigger,
  CertificationItemControls,
} from "@/features/cv/components/editor/CVAdminControls";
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
        <SectionHeader index="04" title="CERTIFICACIONES" action={<CertificationAddTrigger />} />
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

            return (
              <article
                key={cert.id}
                className="group flex flex-col justify-between rounded-[2px] border border-border-subtle bg-surface p-5 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-crimson"
              >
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

                    <div className="flex shrink-0 items-center gap-1.5">
                      {cert.certificate_image_url ? (
                        <a
                          href={cert.certificate_image_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Ver certificado de ${nameText}`}
                          title="Ver certificado"
                          className="text-ink-muted transition-colors hover:text-crimson"
                        >
                          <FileImage className="h-4 w-4" />
                        </a>
                      ) : null}
                      {cert.credential_url ? (
                        <a
                          href={cert.credential_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Verificar credencial de ${nameText}`}
                          title="Verificar credencial"
                          className="text-crimson transition-transform duration-200 hover:translate-x-0.5 hover:-translate-y-0.5"
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </a>
                      ) : null}
                    </div>
                  </div>

                  <h3 className="font-sans text-[15px] font-semibold leading-snug text-ink-primary">
                    {cert.credential_url ? (
                      <a
                        href={cert.credential_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="transition-colors hover:text-crimson"
                      >
                        {nameText}
                      </a>
                    ) : (
                      nameText
                    )}
                  </h3>
                </div>

                <div>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
                    <div className="flex min-w-0 items-center gap-2">
                      {cert.issuer_logo_url ? (
                        <div className="relative h-6 w-6 shrink-0 overflow-hidden rounded-[2px] border border-border-subtle bg-canvas">
                          <Image
                            src={cert.issuer_logo_url}
                            alt={`Logo de ${cert.issuer}`}
                            fill
                            sizes="24px"
                            className="object-contain p-0.5"
                          />
                        </div>
                      ) : null}
                      <p className="truncate text-xs leading-snug text-ink-secondary">
                        {cert.issuer}
                      </p>
                    </div>
                    {distinctionText ? (
                      <span className="shrink-0 font-mono text-[11px] tracking-[0.06em] text-ink-muted uppercase">
                        {issued}
                      </span>
                    ) : null}
                  </div>
                  <CertificationItemControls certification={cert} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
