import { ArrowUpRight, BookOpen, Compass, Gamepad2, Music } from "lucide-react";
import Link from "next/link";

import { HudFrame, SectionHeader } from "@/components/hud";
import {
  InterestAddTrigger,
  InterestItemControls,
} from "@/features/cv/components/editor/CVAdminControls";
import type { InterestItem, SupportedLang } from "@/features/cv/types";
import { getLocalizedText } from "@/lib/i18n";

export interface InterestsSectionProps {
  interests: InterestItem[];
  lang: SupportedLang;
}

function InterestIcon({ iconKey }: { iconKey: string | null }) {
  const normalized = (iconKey ?? "").toLowerCase();
  if (normalized === "gamepad-2") {
    return <Gamepad2 className="h-5 w-5 shrink-0 text-crimson" strokeWidth={1.75} />;
  }
  if (normalized === "book-open") {
    return <BookOpen className="h-5 w-5 shrink-0 text-crimson" strokeWidth={1.75} />;
  }
  if (normalized === "music") {
    return <Music className="h-5 w-5 shrink-0 text-crimson" strokeWidth={1.75} />;
  }
  return <Compass className="h-5 w-5 shrink-0 text-crimson" strokeWidth={1.75} />;
}

export function InterestsSection({ interests, lang }: InterestsSectionProps) {
  return (
    <section aria-labelledby="section-interests" className="space-y-6">
      <div id="section-interests">
        <SectionHeader
          index="06"
          title="BITÁCORAS E INTERESES PERSONALES"
          action={<InterestAddTrigger />}
        />
      </div>

      {interests.length === 0 ? (
        <p className="rounded-[2px] border border-border-subtle bg-surface p-5 font-mono text-xs text-ink-muted uppercase">
          Sin intereses registrados.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {interests.map((interest) => {
            const titleText = getLocalizedText(interest.title, lang);
            const descriptionText = getLocalizedText(interest.description, lang);
            const isExternal = interest.link_url?.startsWith("http") ?? false;

            return (
              <HudFrame key={interest.id} interactive className="h-full p-5">
                <div className="flex h-full flex-col justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] border border-crimson-border bg-crimson-soft">
                      <InterestIcon iconKey={interest.icon_key} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-mono text-xs font-semibold tracking-[0.1em] text-ink-primary uppercase">
                          {`[ ${titleText} ]`}
                        </h3>
                        {interest.link_url ? (
                          isExternal ? (
                            <a
                              href={interest.link_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Abrir ${titleText}`}
                              className="text-crimson transition-transform duration-200 hover:translate-x-0.5 hover:-translate-y-0.5"
                            >
                              <ArrowUpRight className="h-4 w-4 shrink-0" />
                            </a>
                          ) : (
                            <Link
                              href={interest.link_url}
                              aria-label={`Abrir ${titleText}`}
                              className="text-crimson transition-transform duration-200 hover:translate-x-0.5 hover:-translate-y-0.5"
                            >
                              <ArrowUpRight className="h-4 w-4 shrink-0" />
                            </Link>
                          )
                        ) : null}
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                        {descriptionText}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="font-mono text-[10px] tracking-[0.12em] text-ink-muted uppercase">
                      {interest.link_url ? "EXPLORAR COLECCIÓN" : "ARCHIVO EN PREPARACIÓN"}
                    </p>
                    <InterestItemControls interest={interest} />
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
