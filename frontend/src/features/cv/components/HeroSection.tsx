import { Download, ExternalLink, Github, Globe, Linkedin, MapPin, Phone } from "lucide-react";
import Image from "next/image";

import { HudFrame, StatusBadge } from "@/components/hud";
import { Button } from "@/components/ui/button";
import { CopyableEmailChip } from "@/features/cv/components/CopyableEmailChip";
import { ProfileEditTrigger } from "@/features/cv/components/editor/CVAdminControls";
import { getInitialsMonogram } from "@/features/cv/service";
import type { ProfileData, SocialLink, SupportedLang } from "@/features/cv/types";
import { getLocalizedText } from "@/lib/i18n";

export interface HeroSectionProps {
  profile: ProfileData;
  lang: SupportedLang;
}

function renderCrimsonInitialName(fullName: string) {
  const words = fullName.trim().split(/\s+/);
  return words.map((word, index) => {
    const firstChar = word.slice(0, 1);
    const rest = word.slice(1);
    return (
      <span key={`${word}-${index}`} className="inline-block">
        <span className="text-crimson">{firstChar}</span>
        <span>{rest}</span>
        {index < words.length - 1 ? "\u00A0" : ""}
      </span>
    );
  });
}

function SocialIcon({ platform }: { platform: string }) {
  const normalized = platform.toLowerCase();
  if (normalized === "linkedin") {
    return <Linkedin className="h-3.5 w-3.5 shrink-0 text-crimson" strokeWidth={1.75} />;
  }
  if (normalized === "github") {
    return <Github className="h-3.5 w-3.5 shrink-0 text-crimson" strokeWidth={1.75} />;
  }
  return <Globe className="h-3.5 w-3.5 shrink-0 text-crimson" strokeWidth={1.75} />;
}

function SocialChip({ link }: { link: SocialLink }) {
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group inline-flex items-center gap-2 rounded-[2px] border border-border-subtle bg-surface px-3 py-2 font-mono text-xs text-ink-primary transition-colors duration-200 hover:border-crimson hover:text-crimson"
    >
      <SocialIcon platform={link.platform} />
      <span className="truncate">{link.label}</span>
      <ExternalLink className="h-3 w-3 shrink-0 text-ink-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-crimson" />
    </a>
  );
}

export function HeroSection({ profile, lang }: HeroSectionProps) {
  const headline = getLocalizedText(profile.headline, lang);
  const availability = getLocalizedText(profile.availability_label, lang);
  const monogram = getInitialsMonogram(profile.full_name);

  return (
    <section aria-label="Presentación principal" className="space-y-8 md:space-y-10">
      <div className="grid items-center gap-10 md:grid-cols-[1.3fr_0.7fr] md:gap-12">
        <div className="relative space-y-5">
          <svg
            aria-hidden="true"
            viewBox="0 0 120 120"
            className="pointer-events-none absolute -top-6 -left-6 hidden h-28 w-28 text-crimson opacity-[0.12] sm:block"
          >
            <circle cx="60" cy="60" r="46" fill="none" stroke="currentColor" strokeWidth="1" />
            <circle
              cx="60"
              cy="60"
              r="30"
              fill="none"
              stroke="currentColor"
              strokeDasharray="3 4"
              strokeWidth="1"
            />
            <path d="M60 6 L60 114 M6 60 L114 60" stroke="currentColor" strokeWidth="0.75" />
            <polygon
              points="60,22 72,60 60,98 48,60"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
          </svg>

          <h1 className="relative font-display text-3xl font-bold leading-[1.08] tracking-wide text-ink-primary uppercase sm:text-4xl md:text-[3.25rem]">
            {renderCrimsonInitialName(profile.full_name)}
          </h1>

          <p className="font-mono text-xs font-medium tracking-[0.14em] text-ink-secondary uppercase sm:text-sm">
            {headline}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <StatusBadge active={profile.is_available}>{availability}</StatusBadge>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {profile.cv_pdf_url ? (
              <Button variant="outline" asChild>
                <a href={profile.cv_pdf_url} target="_blank" rel="noopener noreferrer">
                  <Download className="h-3.5 w-3.5" />
                  <span>DESCARGAR CV PDF</span>
                </a>
              </Button>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="outline" disabled>
                  <Download className="h-3.5 w-3.5" />
                  <span>DESCARGAR CV PDF</span>
                </Button>
                <span className="font-mono text-[11px] tracking-[0.1em] text-ink-muted uppercase">
                  [ PDF PENDIENTE DE CARGA ]
                </span>
              </div>
            )}
            <ProfileEditTrigger profile={profile} />
          </div>
        </div>

        <div className="mx-auto w-full max-w-[280px] md:ml-auto md:mr-0 md:max-w-[300px]">
          <div className="relative p-3">
            <svg
              aria-hidden="true"
              viewBox="0 0 300 360"
              className="pointer-events-none absolute inset-0 h-full w-full text-crimson opacity-35"
            >
              <line x1="0" y1="36" x2="300" y2="36" stroke="currentColor" strokeWidth="0.6" />
              <line x1="0" y1="324" x2="300" y2="324" stroke="currentColor" strokeWidth="0.6" />
              <line x1="28" y1="0" x2="28" y2="360" stroke="currentColor" strokeWidth="0.6" />
              <line x1="272" y1="0" x2="272" y2="360" stroke="currentColor" strokeWidth="0.6" />
              <circle
                cx="150"
                cy="180"
                r="118"
                fill="none"
                stroke="currentColor"
                strokeDasharray="4 6"
                strokeWidth="0.8"
              />
            </svg>

            <HudFrame className="overflow-hidden p-2">
              <div className="relative aspect-[4/5] w-full overflow-hidden border border-border-subtle bg-surface-muted/60">
                {profile.avatar_url ? (
                  <Image
                    src={profile.avatar_url}
                    alt={profile.full_name}
                    fill
                    sizes="(max-width: 768px) 280px, 300px"
                    className="object-cover"
                    priority
                  />
                ) : (
                  <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 180 180"
                      className="h-36 w-36 text-crimson opacity-80"
                    >
                      <circle
                        cx="90"
                        cy="90"
                        r="72"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1"
                        opacity="0.45"
                      />
                      <circle
                        cx="90"
                        cy="90"
                        r="54"
                        fill="none"
                        stroke="currentColor"
                        strokeDasharray="3 5"
                        strokeWidth="1"
                        opacity="0.7"
                      />
                      <polygon
                        points="90,26 154,90 90,154 26,90"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.2"
                      />
                      <line
                        x1="90"
                        y1="10"
                        x2="90"
                        y2="170"
                        stroke="currentColor"
                        strokeWidth="0.6"
                        opacity="0.4"
                      />
                      <line
                        x1="10"
                        y1="90"
                        x2="170"
                        y2="90"
                        stroke="currentColor"
                        strokeWidth="0.6"
                        opacity="0.4"
                      />
                    </svg>
                    <span className="absolute font-display text-3xl font-bold tracking-[0.2em] text-ink-primary">
                      {monogram}
                    </span>
                    <p className="mt-4 font-mono text-[10px] tracking-[0.14em] text-ink-muted uppercase">
                      ARCHIVE // PORTRAIT_UNIT
                    </p>
                  </div>
                )}
              </div>
            </HudFrame>
          </div>
        </div>
      </div>

      <div
        aria-label="Información de contacto"
        className="flex flex-wrap items-center gap-2.5 border-y border-border-subtle py-4"
      >
        <CopyableEmailChip email={profile.email} />

        {profile.phone ? (
          <a
            href={`tel:${profile.phone.replace(/\s+/g, "")}`}
            className="inline-flex items-center gap-2 rounded-[2px] border border-border-subtle bg-surface px-3 py-2 font-mono text-xs text-ink-primary transition-colors duration-200 hover:border-crimson hover:text-crimson"
          >
            <Phone className="h-3.5 w-3.5 shrink-0 text-crimson" strokeWidth={1.75} />
            <span>{profile.phone}</span>
          </a>
        ) : null}

        <div className="inline-flex items-center gap-2 rounded-[2px] border border-border-subtle bg-surface px-3 py-2 font-mono text-xs text-ink-secondary">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-crimson" strokeWidth={1.75} />
          <span>{profile.location}</span>
        </div>

        {profile.social_links.map((link) => (
          <SocialChip key={`${link.platform}-${link.url}`} link={link} />
        ))}
      </div>
    </section>
  );
}
