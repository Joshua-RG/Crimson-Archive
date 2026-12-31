import type { Metadata } from "next";

import { PortfolioErrorState, PortfolioView } from "@/features/portfolio/components";
import { getPortfolioData } from "@/features/portfolio/service";
import type { PortfolioAggregate, SupportedLang } from "@/features/portfolio/types";
import { ApiError } from "@/lib/api-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Portfolio — Crimson Archive",
  description:
    "Proyectos destacados de ingeniería de software, inteligencia artificial y desarrollo backend.",
};

interface PortfolioPageProps {
  searchParams: Promise<{ lang?: string; skill?: string }>;
}

function parseLang(raw: string | undefined): SupportedLang {
  return raw === "en" ? "en" : "es";
}

export default async function PortfolioPage({ searchParams }: PortfolioPageProps) {
  const params = await searchParams;
  const lang = parseLang(params.lang);
  const initialSkill = params.skill?.trim() || null;

  let portfolio: PortfolioAggregate | null = null;
  let errorMessage: string | undefined;

  try {
    portfolio = await getPortfolioData(lang);
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      errorMessage = err.message;
    } else {
      errorMessage = "No se pudo cargar la información del portfolio desde el servidor.";
    }
  }

  if (!portfolio) {
    return <PortfolioErrorState message={errorMessage} />;
  }

  return <PortfolioView portfolio={portfolio} lang={lang} initialSkill={initialSkill} />;
}
