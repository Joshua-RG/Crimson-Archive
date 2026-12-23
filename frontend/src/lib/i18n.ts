export type SupportedLang = "es" | "en";

export interface LocalizedText {
  es: string;
  en?: string | null;
}

export interface LocalizedTextRead extends LocalizedText {
  value: string;
}

export function getLocalizedText(
  field: LocalizedText | LocalizedTextRead | null | undefined,
  lang: SupportedLang = "es",
): string {
  if (!field) {
    return "";
  }

  const candidate = lang === "en" ? field.en : field.es;
  if (candidate && candidate.trim().length > 0) {
    return candidate;
  }

  if (field.es && field.es.trim().length > 0) {
    return field.es;
  }

  if ("value" in field && field.value.trim().length > 0) {
    return field.value;
  }

  return "";
}
