import { fetchFullCV } from "@/lib/api-client";
import type { CVAggregate, SupportedLang } from "@/features/cv/types";

const MONTHS_ES = [
  "Ene.",
  "Feb.",
  "Mar.",
  "Abr.",
  "May.",
  "Jun.",
  "Jul.",
  "Ago.",
  "Sep.",
  "Oct.",
  "Nov.",
  "Dic.",
] as const;

const MONTHS_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export async function getCVData(lang: SupportedLang = "es"): Promise<CVAggregate> {
  return fetchFullCV(lang);
}

export function formatMonthYear(isoDate: string, lang: SupportedLang = "es"): string {
  const parts = isoDate.split("-");
  const year = parts[0];
  const monthNum = Number(parts[1]);
  if (!year || Number.isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
    return isoDate;
  }
  const months = lang === "en" ? MONTHS_EN : MONTHS_ES;
  return `${months[monthNum - 1]} ${year}`;
}

export function formatExperiencePeriod(
  startDate: string,
  endDate: string | null,
  isCurrent: boolean,
  lang: SupportedLang = "es",
): string {
  const start = formatMonthYear(startDate, lang);
  if (isCurrent || !endDate) {
    return `${start} - ${lang === "en" ? "Present" : "Actualidad"}`;
  }
  return `${start} - ${formatMonthYear(endDate, lang)}`;
}

export function formatYearRange(
  startDate: string,
  endDate: string | null,
  lang: SupportedLang = "es",
): string {
  const startYear = startDate.split("-")[0] ?? startDate;
  if (!endDate) {
    return `${startYear} - ${lang === "en" ? "Present" : "Actualidad"}`;
  }
  const endYear = endDate.split("-")[0] ?? endDate;
  return `${startYear} - ${endYear}`;
}

export function getInitialsMonogram(name: string): string {
  const words = name
    .split(/\s+/)
    .map((word) => word.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]/g, ""))
    .filter((word) => word.length > 0);
  if (words.length === 0) {
    return "CA";
  }
  if (words.length === 1) {
    return (words[0] ?? "CA").slice(0, 2).toUpperCase();
  }
  return `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`.toUpperCase();
}
