import { AlertTriangle } from "lucide-react";

import { HudFrame } from "@/components/hud";

export interface PortfolioErrorStateProps {
  message?: string;
}

export function PortfolioErrorState({
  message = "No se pudo conectar con la API del portfolio en este momento.",
}: PortfolioErrorStateProps) {
  return (
    <section className="py-12">
      <HudFrame className="mx-auto max-w-xl p-6 text-center md:p-8">
        <AlertTriangle className="mx-auto h-8 w-8 text-crimson" strokeWidth={1.75} />
        <p className="mt-4 font-mono text-xs font-semibold tracking-[0.14em] text-crimson uppercase">
          SYSTEM ARCHIVE // PORTFOLIO_ERROR
        </p>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{message}</p>
      </HudFrame>
    </section>
  );
}
