import { Quote } from "lucide-react";

import { HudFrame, SectionHeader } from "@/components/hud";
import { ProfileEditTrigger } from "@/features/cv/components/editor/CVAdminControls";
import type { ProfileData, SupportedLang } from "@/features/cv/types";
import { getLocalizedText } from "@/lib/i18n";

export interface DossierSectionProps {
  profile: ProfileData;
  lang: SupportedLang;
}

export function DossierSection({ profile, lang }: DossierSectionProps) {
  const bioProfessional = getLocalizedText(profile.bio_professional, lang);
  const bioPersonal = getLocalizedText(profile.bio_personal, lang);

  return (
    <section aria-labelledby="section-dossier" className="space-y-6">
      <div id="section-dossier">
        <SectionHeader
          index="01"
          title="DOSSIER / SOBRE MÍ"
          action={<ProfileEditTrigger profile={profile} label="EDITAR BIO" />}
        />
      </div>

      <HudFrame className="p-6 md:p-8">
        <div className="flex items-start gap-4">
          <Quote className="mt-1 h-5 w-5 shrink-0 text-crimson" strokeWidth={1.75} />
          <div className="space-y-4">
            <p className="text-[15px] leading-[1.7] text-ink-primary">{bioProfessional}</p>
            {bioPersonal ? (
              <p className="text-[15px] leading-[1.7] text-ink-secondary">{bioPersonal}</p>
            ) : null}
            <p className="pt-1 font-mono text-[11px] tracking-[0.14em] text-ink-muted uppercase">
              [ CLASIFICACIÓN: CS_GRADUATE // DATA · BACKEND · IA ]
            </p>
          </div>
        </div>
      </HudFrame>
    </section>
  );
}
