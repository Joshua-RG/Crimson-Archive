import { ArrowRight, ExternalLink } from "lucide-react";

import { BrushDivider } from "@/components/hud";
import { Button } from "@/components/ui/button";
import type { ProfileData } from "@/features/cv/types";

export interface ContactBannerSectionProps {
  profile: ProfileData;
}

export function ContactBannerSection({ profile }: ContactBannerSectionProps) {
  const linkedin = profile.social_links.find((link) => link.platform.toLowerCase() === "linkedin");

  return (
    <section aria-label="Contacto y cierre" className="space-y-6 pt-4">
      <BrushDivider weight="thin" />

      <div className="flex flex-col items-start justify-between gap-6 rounded-[2px] border border-border-subtle bg-surface p-6 sm:flex-row sm:items-center md:p-8">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] tracking-[0.14em] text-crimson uppercase">
            CONEXIÓN DIRECTA // CONTACTO
          </p>
          <h2 className="font-display text-2xl font-bold tracking-wide text-ink-primary uppercase sm:text-3xl">
            ¿TRABAJAMOS JUNTOS?
          </h2>
          <p className="max-w-lg text-sm leading-relaxed text-ink-secondary">
            Abierto a oportunidades en Analítica de Datos/BI, Ingeniería Backend e Inteligencia
            Artificial.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" asChild>
            <a href={`mailto:${profile.email}`}>
              <span>ENVIAR MENSAJE</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </Button>

          {linkedin ? (
            <Button variant="outline" asChild>
              <a href={linkedin.url} target="_blank" rel="noopener noreferrer">
                <span>LINKEDIN</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
