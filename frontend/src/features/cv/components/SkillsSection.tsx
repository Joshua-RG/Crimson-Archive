import { HudFrame, SectionHeader, TechTag } from "@/components/hud";
import {
  LanguageItemControls,
  SkillItemControls,
  SkillsAndLanguagesAddTriggers,
} from "@/features/cv/components/editor/CVAdminControls";
import type {
  GroupedSkills,
  LanguageItem,
  SkillCategory,
  SupportedLang,
} from "@/features/cv/types";
import { getLocalizedText } from "@/lib/i18n";

export interface SkillsSectionProps {
  skills: GroupedSkills;
  languages: LanguageItem[];
  lang: SupportedLang;
}

interface CategoryConfig {
  key: SkillCategory;
  label: string;
}

const SKILL_CATEGORIES: CategoryConfig[] = [
  { key: "language", label: "LENGUAJES" },
  { key: "framework", label: "FRAMEWORKS Y LIBRERÍAS" },
  { key: "database", label: "BASES DE DATOS" },
  { key: "tool_cloud", label: "HERRAMIENTAS Y NUBE" },
  { key: "soft_skill", label: "HABILIDADES BLANDAS" },
];

export function SkillsSection({ skills, languages, lang }: SkillsSectionProps) {
  return (
    <section aria-labelledby="section-skills" className="space-y-6">
      <div id="section-skills">
        <SectionHeader
          index="05"
          title="SISTEMA DE HABILIDADES E IDIOMAS"
          action={<SkillsAndLanguagesAddTriggers />}
        />
      </div>

      <HudFrame className="p-5 md:p-7">
        <div className="grid grid-cols-1 gap-x-8 gap-y-7 md:grid-cols-2 lg:grid-cols-3">
          {SKILL_CATEGORIES.map((category) => {
            const items = skills[category.key];
            return (
              <div key={category.key} className="space-y-3">
                <div className="space-y-1.5">
                  <h3 className="font-mono text-xs font-semibold tracking-[0.12em] text-ink-primary uppercase">
                    {category.label}
                  </h3>
                  <div className="h-[2px] w-full bg-border-subtle">
                    <div className="h-full w-2/3 bg-crimson" />
                  </div>
                </div>

                {items.length === 0 ? (
                  <p className="font-mono text-[11px] text-ink-muted uppercase">Sin registros</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((skill) => (
                      <TechTag key={skill.id}>
                        <span>{skill.name}</span>
                        <SkillItemControls skill={skill} />
                      </TechTag>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          <div className="space-y-3">
            <div className="space-y-1.5">
              <h3 className="font-mono text-xs font-semibold tracking-[0.12em] text-ink-primary uppercase">
                IDIOMAS
              </h3>
              <div className="h-[2px] w-full bg-border-subtle">
                <div className="h-full w-2/3 bg-crimson" />
              </div>
            </div>

            {languages.length === 0 ? (
              <p className="font-mono text-[11px] text-ink-muted uppercase">Sin registros</p>
            ) : (
              <ul className="space-y-2">
                {languages.map((language) => {
                  const nameText = getLocalizedText(language.name, lang);
                  const levelText = getLocalizedText(language.level, lang);
                  return (
                    <li
                      key={language.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border-subtle bg-surface-muted/60 px-3 py-1.5"
                    >
                      <span className="text-sm font-medium text-ink-primary">{nameText}</span>
                      <div className="flex items-center gap-1.5">
                        <TechTag variant="highlight">{levelText}</TechTag>
                        {language.certification ? (
                          <TechTag>{language.certification}</TechTag>
                        ) : null}
                        <LanguageItemControls language={language} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </HudFrame>
    </section>
  );
}
