import {
  ArrowUpRight,
  Award,
  BookOpen,
  Download,
  Gamepad2,
  Layers,
  Music,
  ShieldCheck,
} from "lucide-react";

import {
  BrushDivider,
  HudFrame,
  SectionHeader,
  StatusBadge,
  TechBadge,
  TechTag,
  TimelineItem,
} from "@/components/hud";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface TokenSwatch {
  token: string;
  label: string;
  swatchClass: string;
}

const TOKEN_SWATCHES: TokenSwatch[] = [
  { token: "--bg-canvas", label: "Pergamino Canvas", swatchClass: "bg-canvas" },
  { token: "--bg-surface", label: "Superficie Tarjeta", swatchClass: "bg-surface" },
  { token: "--bg-surface-muted", label: "Superficie Neutra", swatchClass: "bg-surface-muted" },
  { token: "--ink-primary", label: "Tinta Primaria", swatchClass: "bg-ink-primary" },
  { token: "--ink-secondary", label: "Tinta Secundaria", swatchClass: "bg-ink-secondary" },
  { token: "--accent-crimson", label: "Acento Carmesí", swatchClass: "bg-crimson" },
  { token: "--accent-crimson-soft", label: "Carmesí Suave (RGBA)", swatchClass: "bg-crimson-soft" },
  { token: "--border-strong", label: "Borde Fuerte HUD", swatchClass: "bg-border-strong" },
];

export default function DesignSystemPreviewPage() {
  return (
    <div className="space-y-16 md:space-y-24">
      <section className="grid items-center gap-10 md:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-6">
          <p className="font-mono text-xs tracking-[0.14em] text-ink-muted uppercase">
            DESIGN SYSTEM PREVIEW // COMMIT 5
          </p>

          <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-wide text-ink-primary sm:text-5xl md:text-[3.5rem]">
            <span className="text-crimson">C</span>RIMSON <span className="text-crimson">A</span>
            RCHIVE
          </h1>

          <p className="font-mono text-xs tracking-[0.14em] text-ink-secondary uppercase sm:text-sm">
            ARCHIVO TÁCTICO EDITORIAL // NIER X DARK FANTASY UI
          </p>

          <p className="max-w-xl text-[15px] leading-relaxed text-ink-secondary">
            Vista previa interactiva de tokens visuales, tipografías (Cinzel, Inter y JetBrains
            Mono), textura de pergamino y componentes HUD reutilizables antes de conectar los datos
            reales del CV en el Commit 6.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <StatusBadge active>DISPONIBLE PARA OPORTUNIDADES</StatusBadge>
            <StatusBadge active={false}>MODO LECTURA</StatusBadge>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button variant="primary">
              <Download className="h-3.5 w-3.5" />
              <span>DESCARGAR CV PDF</span>
            </Button>
            <Button variant="outline">
              <span>ACCION SECUNDARIA HUD</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <HudFrame className="p-6">
          <div className="relative flex aspect-[4/5] flex-col items-center justify-center border border-border-subtle bg-canvas/60 p-6 text-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 border border-dashed border-crimson-border"
            />
            <ShieldCheck className="h-10 w-10 text-crimson" strokeWidth={1.5} />
            <p className="mt-4 font-mono text-xs font-medium tracking-[0.14em] text-ink-primary uppercase">
              RETRATO HUD
            </p>
            <p className="mt-1 font-mono text-[11px] tracking-[0.1em] text-ink-muted uppercase">
              RATIO 4:5 // MINIO ASSET
            </p>
          </div>
        </HudFrame>
      </section>

      <section className="space-y-6">
        <SectionHeader index="01" title="PALETA Y TOKENS DE SUPERFICIE" />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TOKEN_SWATCHES.map((item) => (
            <div
              key={item.token}
              className="rounded-[2px] border border-border-subtle bg-surface p-4 transition-colors duration-200 hover:border-crimson"
            >
              <div
                className={`h-12 w-full rounded-[2px] border border-border-subtle ${item.swatchClass}`}
              />
              <p className="mt-3 font-sans text-sm font-semibold text-ink-primary">{item.label}</p>
              <p className="mt-0.5 font-mono text-[11px] tracking-[0.06em] text-ink-muted">
                {item.token}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <SectionHeader index="02" title="MARCOS HUD Y DIVISORES" />

        <HudFrame className="p-6 md:p-8">
          <p className="text-[15px] leading-relaxed text-ink-primary">
            La creatividad vive en los marcos geométricos, divisores de pincelada carmesí,
            tipografía editorial y microetiquetas HUD; el contenido principal mantiene alto
            contraste y lectura limpia.
          </p>
          <p className="mt-4 font-mono text-xs tracking-[0.12em] text-ink-muted uppercase">
            [ CLASIFICACIÓN: HUD_FRAME // VARIANT: SURFACE ]
          </p>
        </HudFrame>

        <div className="space-y-3 rounded-[2px] border border-border-subtle bg-surface p-5">
          <p className="font-mono text-[11px] tracking-[0.1em] text-ink-muted uppercase">
            BRUSH DIVIDER // DEFAULT &amp; THIN
          </p>
          <BrushDivider />
          <BrushDivider weight="thin" />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <HudFrame interactive className="p-5">
            <div className="flex items-start gap-3">
              <Gamepad2 className="mt-0.5 h-5 w-5 shrink-0 text-crimson" strokeWidth={1.75} />
              <div>
                <p className="font-mono text-xs font-semibold tracking-[0.1em] text-ink-primary uppercase">
                  [ VIDEOJUEGOS ]
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                  Colección personal, calificaciones y bitácora de títulos jugados.
                </p>
              </div>
            </div>
          </HudFrame>

          <HudFrame interactive className="p-5">
            <div className="flex items-start gap-3">
              <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-crimson" strokeWidth={1.75} />
              <div>
                <p className="font-mono text-xs font-semibold tracking-[0.1em] text-ink-primary uppercase">
                  [ ANIME Y MANGA ]
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                  Registro de series, lecturas y colecciones personales.
                </p>
              </div>
            </div>
          </HudFrame>

          <HudFrame interactive className="p-5">
            <div className="flex items-start gap-3">
              <Music className="mt-0.5 h-5 w-5 shrink-0 text-crimson" strokeWidth={1.75} />
              <div>
                <p className="font-mono text-xs font-semibold tracking-[0.1em] text-ink-primary uppercase">
                  [ MÚSICA E INSTRUMENTOS ]
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                  Repertorio aprendido en guitarra y piano.
                </p>
              </div>
            </div>
          </HudFrame>
        </div>
      </section>

      <section className="space-y-6">
        <SectionHeader index="03" title="LÍNEA DE TIEMPO Y ETIQUETAS TÁCTICAS" />

        <div>
          <TimelineItem
            title="EXPERIENCIA DE MUESTRA — BACKEND E IA"
            subtitle="Ejemplo de nodo doble carmesí con línea vertical"
            period="MAR. 2026 - JUN. 2026"
            location="LIMA, PERÚ"
            footer={
              <>
                <TechTag>FastAPI</TechTag>
                <TechTag>PostgreSQL</TechTag>
                <TechBadge>pgvector</TechBadge>
                <TechTag variant="highlight">SOLID</TechTag>
                <TechTag variant="solid">20/20</TechTag>
              </>
            }
          >
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-secondary">
              <li>Tarjeta con fondo superficie cálida y transición de borde a carmesí en hover.</li>
              <li>
                Etiquetas tácticas en JetBrains Mono con espaciado técnico y bordes rectos de 2px.
              </li>
            </ul>
          </TimelineItem>

          <TimelineItem
            title="SEGUNDO NODO DE LÍNEA DE TIEMPO"
            subtitle="Estado final de la secuencia (isLast)"
            period="AGO. 2025 - NOV. 2025"
            location="VIRTUAL"
            isLast
            footer={
              <>
                <TechTag>Angular 19</TechTag>
                <TechTag>n8n</TechTag>
                <TechTag>Google Gemini</TechTag>
              </>
            }
          >
            <p className="text-sm leading-relaxed text-ink-secondary">
              El último elemento oculta automáticamente el segmento vertical inferior para cerrar la
              sección con precisión geométrica.
            </p>
          </TimelineItem>
        </div>
      </section>

      <section className="space-y-6">
        <SectionHeader index="04" title="PRIMITIVES SHADCN ADAPTADOS" />

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="hover:border-crimson">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="solid">20/20</Badge>
                <ArrowUpRight className="h-4 w-4 text-crimson" />
              </div>
              <CardTitle className="mt-2">Tarjeta Estándar shadcn/ui</CardTitle>
              <CardDescription>
                Configurada con radio de 2px, tipografía Inter y tokens semánticos CSS.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Badge variant="default">DEFAULT</Badge>
              <Badge variant="highlight">HIGHLIGHT</Badge>
              <Badge variant="solid">SOLID</Badge>
              <Badge variant="outline">OUTLINE</Badge>
            </CardContent>
            <CardFooter className="justify-between">
              <span className="font-mono text-[11px] tracking-[0.08em] text-ink-muted uppercase">
                UI // CARD_SPECIMEN
              </span>
              <Award className="h-4 w-4 text-crimson" />
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 text-crimson">
                <Layers className="h-4 w-4" />
                <span className="font-mono text-xs tracking-[0.12em] uppercase">
                  BUTTON VARIANTS
                </span>
              </div>
              <CardTitle className="mt-1">Botones Tácticos</CardTitle>
              <CardDescription>
                Variantes primary, outline, secondary, ghost y link sin bordes redondeados amplios.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3">
              <Button variant="primary" size="sm">
                PRIMARY
              </Button>
              <Button variant="outline" size="sm">
                OUTLINE
              </Button>
              <Button variant="secondary" size="sm">
                SECONDARY
              </Button>
              <Button variant="ghost" size="sm">
                GHOST
              </Button>
              <Button variant="link" size="sm">
                <span>LINK</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
