import type { PortfolioAggregate, SupportedLang } from "@/features/portfolio/types";
import { fetchPortfolio } from "@/lib/api-client";

export async function getPortfolioData(
  lang: SupportedLang = "es",
  skill?: string,
): Promise<PortfolioAggregate> {
  return fetchPortfolio(lang, skill);
}

export function formatProjectIndex(index: number): string {
  return String(index + 1).padStart(2, "0");
}
