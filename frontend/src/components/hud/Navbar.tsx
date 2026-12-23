"use client";

import { Lock, Menu, Unlock, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import type { SupportedLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export interface NavItem {
  label: string;
  href: string;
  disabled?: boolean;
}

const DEFAULT_NAV_ITEMS: NavItem[] = [
  { label: "CV", href: "/" },
  { label: "PORTFOLIO", href: "/portfolio", disabled: true },
  { label: "COLECCIONES", href: "/collections", disabled: true },
];

export interface NavbarProps {
  items?: NavItem[];
  isAdmin?: boolean;
  lang?: SupportedLang;
  onLockClick?: () => void;
  onLangChange?: (lang: SupportedLang) => void;
}

export function Navbar({
  items = DEFAULT_NAV_ITEMS,
  isAdmin = false,
  lang = "es",
  onLockClick,
  onLangChange,
}: NavbarProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-border-subtle bg-canvas/90 backdrop-blur-sm",
        isAdmin && "border-t-2 border-t-crimson",
      )}
    >
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          href="/"
          className="font-mono text-xs font-medium tracking-[0.14em] text-ink-primary uppercase transition-colors duration-200 hover:text-crimson"
        >
          <span className="font-semibold">A.J.R.G.</span>
          <span className="text-ink-muted">{" // SYSTEM ARCHIVE"}</span>
        </Link>

        <nav aria-label="Navegación principal" className="hidden items-center gap-6 md:flex">
          {items.map((item) => {
            const isActive = pathname === item.href;
            if (item.disabled) {
              return (
                <span
                  key={item.href}
                  aria-disabled="true"
                  title="Próximamente"
                  className="cursor-not-allowed font-mono text-xs tracking-[0.12em] text-ink-muted uppercase"
                >
                  {`[ ${item.label} ]`}
                </span>
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative py-1 font-mono text-xs font-medium tracking-[0.12em] uppercase transition-colors duration-200",
                  isActive ? "text-crimson" : "text-ink-primary hover:text-crimson",
                )}
              >
                {`[ ${item.label} ]`}
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rotate-45 bg-crimson"
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <button
            type="button"
            onClick={onLockClick}
            disabled={!onLockClick}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium tracking-[0.1em] uppercase transition-colors duration-200",
              isAdmin
                ? "border-crimson bg-crimson-soft text-crimson"
                : "border-border-subtle bg-transparent text-ink-secondary hover:border-border-strong hover:text-ink-primary",
              !onLockClick && "cursor-default",
            )}
          >
            {isAdmin ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            <span>{isAdmin ? "MODO EDICIÓN" : "MODO LECTURA"}</span>
          </button>

          <div
            role="group"
            aria-label="Selector de idioma"
            className="inline-flex overflow-hidden rounded-[2px] border border-crimson"
          >
            {(["es", "en"] as const).map((code) => {
              const selected = lang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onLangChange?.(code)}
                  disabled={!onLangChange}
                  className={cn(
                    "px-2 py-1 font-mono text-[11px] font-medium tracking-[0.1em] uppercase transition-colors duration-200",
                    selected
                      ? "bg-crimson text-on-crimson"
                      : "bg-transparent text-crimson hover:bg-crimson-soft",
                    !onLangChange && "cursor-default",
                  )}
                >
                  {code}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
          className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-border-subtle text-ink-primary transition-colors hover:border-crimson hover:text-crimson md:hidden"
        >
          {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileMenuOpen ? (
        <div className="border-t border-border-subtle bg-surface px-5 py-4 md:hidden">
          <nav aria-label="Navegación móvil" className="flex flex-col gap-3">
            {items.map((item) => {
              const isActive = pathname === item.href;
              if (item.disabled) {
                return (
                  <span
                    key={item.href}
                    className="font-mono text-xs tracking-[0.12em] text-ink-muted uppercase"
                  >
                    {`[ ${item.label} ]`}
                  </span>
                );
              }
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-2 font-mono text-xs font-medium tracking-[0.12em] uppercase",
                    isActive ? "text-crimson" : "text-ink-primary",
                  )}
                >
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="inline-block h-1.5 w-1.5 rotate-45 bg-crimson"
                    />
                  ) : null}
                  <span>{`[ ${item.label} ]`}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3">
            <button
              type="button"
              onClick={onLockClick}
              disabled={!onLockClick}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium tracking-[0.1em] uppercase",
                isAdmin
                  ? "border-crimson bg-crimson-soft text-crimson"
                  : "border-border-subtle text-ink-secondary",
              )}
            >
              {isAdmin ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              <span>{isAdmin ? "MODO EDICIÓN" : "MODO LECTURA"}</span>
            </button>

            <span className="font-mono text-[11px] tracking-[0.1em] text-ink-muted uppercase">
              {`IDIOMA: ${lang.toUpperCase()}`}
            </span>
          </div>
        </div>
      ) : null}
    </header>
  );
}
