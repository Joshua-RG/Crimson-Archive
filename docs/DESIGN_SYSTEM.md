# Design System — Crimson Archive (NieR × Dark Fantasy Editorial)

> **Propósito:** Este documento es la fuente única de verdad visual para toda la aplicación web (CV, Portfolio y futuras colecciones personales). Todo agente de IA o desarrollador debe seguir estrictamente estos tokens, tipografías, componentes y reglas de estilo para garantizar consistencia absoluta.
>
> **Stack UI:** Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui + Lucide Icons.

---

## 1. Identidad y Filosofía Visual

* **Concepto:** *"Archivo Táctico Editorial"*. Combina la calidez artística de un manuscrito/pergamino clásico con la precisión geométrica de un HUD de interfaz de videojuego (inspirado en *NieR:Automata* y *Dark Souls*).
* **Tono:** Artístico, sobrio, técnico y memorable. Nunca genérico ni estilo "SaaS corporativo con degradados neón".
* **Regla de Oro de Legibilidad:** La creatividad vive en los marcos, divisores, tipografía de títulos y detalles en rojo carmesí; el contenido principal (descripciones, experiencia, proyectos) debe mantenerse limpio, escaneable y con alto contraste (WCAG AA+).
* **Ritmo de Página:** Diseño **vertical con scroll natural** y aire generoso entre secciones. Nunca amontonar toda la información en una sola pantalla.

---

## 2. Paleta de Colores (Design Tokens)

### 2.1 Tema Principal: Pergamino y Carmesí (Light Mode)
Basado directamente en la referencia visual aprobada.

| Token Semántico | Hex | Uso Principal |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F4EFE6` | Fondo principal de toda la página (pergamino cálido). |
| `--bg-surface` | `#FAF7F0` | Fondo de tarjetas, paneles y modales elevados. |
| `--bg-surface-muted` | `#EAE2D3` | Fondos secundarios, barra de contacto, etiquetas neutras. |
| `--ink-primary` | `#1C1917` | Títulos, texto principal e íconos activos (tinta carbón). |
| `--ink-secondary` | `#57534E` | Párrafos descriptivos, subtítulos y fechas. |
| `--ink-muted` | `#8C8478` | Metadatos de HUD, numeraciones sutiles, placeholders. |
| `--accent-crimson` | `#9E1B1B` | Color protagonista: iniciales destacadas, pinceladas, nodos de timeline, botones primarios, estados activos. |
| `--accent-crimson-hover` | `#7F1414` | Estado `:hover` de botones y enlaces carmesí. |
| `--accent-crimson-soft` | `#F5E2E2` | Fondo suave para badges destacados, tags activos o alertas. |
| `--border-subtle` | `#D6CCBC` | Líneas finas (1px) de tarjetas, tablas y retículas HUD. |
| `--border-strong` | `#B8AB96` | Bordes en `:hover`, separadores principales. |

### 2.2 Tema Secundario Preparado: Obsidiana y Carmesí (Dark Mode futuro)
Definir las variables desde el inicio para poder activar modo oscuro más adelante sin refactorizar componentes.

| Token Semántico | Hex | Uso Principal |
| :--- | :--- | :--- |
| `--bg-canvas` | `#111010` | Fondo principal obsidiana mate. |
| `--bg-surface` | `#1A1817` | Tarjetas y contenedores. |
| `--bg-surface-muted` | `#24211F` | Superficies secundarias y tags. |
| `--ink-primary` | `#F2ECE1` | Texto principal marfil. |
| `--ink-secondary` | `#B5ADA0` | Texto secundario ceniza cálida. |
| `--accent-crimson` | `#C92A2A` | Carmesí ligeramente más luminoso para contraste sobre oscuro. |
| `--border-subtle` | `#2E2A27` | Líneas HUD discretas. |

### 2.3 Implementación en CSS (`globals.css`)
Todos los colores deben consumirse vía variables CSS mapeadas a Tailwind/shadcn, **nunca** con valores hexadecimales hardcodeados dentro de componentes.

```css
:root {
  --bg-canvas: #F4EFE6;
  --bg-surface: #FAF7F0;
  --bg-surface-muted: #EAE2D3;
  --ink-primary: #1C1917;
  --ink-secondary: #57534E;
  --ink-muted: #8C8478;
  --accent-crimson: #9E1B1B;
  --accent-crimson-hover: #7F1414;
  --accent-crimson-soft: rgba(158, 27, 27, 0.10);
  --border-subtle: #D6CCBC;
  --border-strong: #B8AB96;
}
```

---

## 3. Sistema Tipográfico

Se utilizan exactamente **3 familias tipográficas** (todas disponibles en `next/font/google`):

1. **Display / Editorial (`Cinzel`):**
   * **Uso:** Nombre en el Hero, títulos de página y encabezados de alto impacto.
   * **Pesos:** `600`, `700`.
   * **Detalle artístico:** En el Hero principal, la primera letra de cada palabra del nombre puede resaltarse en `--accent-crimson`.
2. **Cuerpo y Lectura (`Inter`):**
   * **Uso:** Descripciones, logros de experiencia, resúmenes de proyectos, textos largos.
   * **Pesos:** `400`, `500`, `600`.
3. **HUD / Técnico (`JetBrains Mono`):**
   * **Uso:** Navegación (`[ CV ]`, `[ PORTFOLIO ]`), prefijos de sección (`01 // EXPERIENCIA`), fechas, badges de estado, etiquetas de tecnología y botón de modo edición.
   * **Pesos:** `400`, `500`.
   * **Estilo:** Mayúsculas (`uppercase`) con espaciado de letras amplio (`tracking-[0.12em]`).

### Escala Tipográfica Base

| Rol | Fuente | Tamaño (Desktop / Mobile) | Tracking / Altura |
| :--- | :--- | :--- | :--- |
| **Hero Title** | `Cinzel` | `3.5rem` (56px) / `2.25rem` (36px) | `leading-[1.08]`, `tracking-wide` |
| **Section Heading (`01 // ...`)** | `JetBrains Mono` | `0.95rem` (15px) / `0.875rem` | `uppercase`, `tracking-[0.15em]`, `font-semibold` |
| **Card Title** | `Inter` o `Cinzel` | `1.125rem` (18px) | `font-semibold`, `leading-snug` |
| **Body Text** | `Inter` | `0.95rem` (15px) | `leading-relaxed` (`1.65`) |
| **HUD Micro-label / Tag** | `JetBrains Mono` | `0.75rem` (12px) | `uppercase`, `tracking-[0.08em]` |

---

## 4. Texturas, Motivos Artísticos y Geometría HUD

Estos 5 elementos son la firma visual del sitio y deben encapsularse como **componentes reutilizables**:

1. **Textura de Papel (Global Overlay):**
   * Aplicar una capa fija `pointer-events-none` sobre el `body` con un ruido SVG (`feTurbulence`) a `opacity: 0.035` para dar sensación orgánica de pergamino sin afectar el rendimiento.
2. **Divisor de Pincelada Carmesí (`<BrushDivider />`):**
   * Cada sección numerada (`01 // EXPERIENCIA`, `02 // EDUCACIÓN`, etc.) lleva una línea horizontal con estética de trazo de pincel en `--accent-crimson` en lugar de un `<hr>` plano.
   * Implementar como componente SVG inline escalable (`preserveAspectRatio="none"`).
3. **Esquinas Tácticas HUD (`<HudFrame />`):**
   * Tarjetas principales y bloques destacados (como *Dossier / Sobre mí* o *Intereses*) llevan bordes finos de `1px solid var(--border-subtle)` y **escuadras en L** de `10px × 10px` en las 4 esquinas usando `--accent-crimson` (grosor `1.5px`–`2px`).
   * **Border Radius:** Siempre recto o casi recto (`rounded-none` o `rounded-[2px]`). **Prohibido usar `rounded-xl` o `rounded-2xl`** que rompan la estética táctica.
4. **Indicadores de Rombo (`◆`):**
   * El rombo pequeño en `--accent-crimson` se usa para: estado activo en la navbar, indicador de disponibilidad (`◆ DISPONIBLE PARA OPORTUNIDADES`) y viñetas especiales.
5. **Línea de Tiempo Vertical (`<TimelineItem />`):**
   * Línea vertical fina (`1px`) en `--border-strong` con un nodo circular doble (anillo externo fino + punto interior sólido en `--accent-crimson`).

---

## 5. Layout, Espaciado y Estructura de Página

* **Contenedor Principal:** `max-w-5xl` (`1024px`) centrado con padding lateral `px-5 sm:px-8`.
* **Espaciado entre Secciones:** `space-y-16 md:space-y-24` para mantener lectura pausada y editorial.
* **Sistema de Numeración:** Toda sección principal dentro de una página sigue el patrón:
  `{NN} // {TÍTULO EN MAYÚSCULAS}` (ej. `01 // EXPERIENCIA PROFESIONAL`, `02 // PROYECTOS DESTACADOS`).
* **Responsive:**
  * Desktop: Hero en 2 columnas (Izquierda: Nombre, rol, disponibilidad y CTA; Derecha: Retrato con retícula geométrica HUD). Grids de 2 o 3 columnas para certificaciones, habilidades e intereses.
  * Mobile: Hero apilado verticalmente (retrato más compacto arriba o abajo según prioridad), grids a 1 columna, navbar con menú desplegable táctico.

---

## 6. Especificación de Componentes (shadcn/ui Customizado)

### 6.1 Barra de Navegación (`Navbar`)
* Sticky superior con fondo `--bg-canvas` al 90% + `backdrop-blur-sm` y borde inferior `1px solid var(--border-subtle)`.
* **Izquierda:** Marca monograma en `JetBrains Mono` (`A.J.R.G. // SYSTEM ARCHIVE`).
* **Centro:** Enlaces entre corchetes `[ CV ]`, `[ PORTFOLIO ]`, `[ COLECCIONES ]`. El enlace activo se resalta en `--accent-crimson` con un rombo `◆` debajo.
* **Derecha:** Botón discreto del candado de edición (`[ 🔒 MODO LECTURA ]` / `[ 🔓 MODO EDICIÓN ]`) + selector preparado para idioma (`ES / EN`).

### 6.2 Botones (`Button`)
* **Primary (Acción principal):** Fondo `--accent-crimson`, texto `#FAF7F0`, `JetBrains Mono`, uppercase, sin bordes redondeados (`rounded-[2px]`). Hover: `--accent-crimson-hover`.
* **Secondary / HUD Outline (ej. Descargar CV):** Fondo transparente, borde `1px solid var(--accent-crimson)`, texto `--accent-crimson`, con sutil relleno `--accent-crimson-soft` al hacer hover.
* **Ghost / Link:** Texto `--ink-primary` con flecha diagonal `↗` que se desplaza `2px` en hover.

### 6.3 Tarjetas (`Card`)
* **Tarjetas de Experiencia / Proyecto:** Fondo `--bg-surface`, borde `1px solid var(--border-subtle)`, padding `p-5 md:p-6`. En hover, el borde cambia a `--accent-crimson` con transición suave de `200ms`.
* **Tarjetas de Certificación:** Compactas en grid de 2 o 3 columnas, con badge pequeño en `--accent-crimson` (ej. `20/20`, `AWS/AI`) y flecha `↗` en la esquina superior derecha si tiene enlace verificable.
* **Tarjetas de Intereses / Puente a Colecciones:** Marco con `<HudFrame />`, ícono temático, título entre corchetes (`[ JUEGOS JUGADOS ]`) y descripción breve.

### 6.4 Etiquetas y Badges (`Badge`)
* **Tech Tag:** `JetBrains Mono`, `11px`, fondo `--bg-surface-muted`, borde `1px solid var(--border-subtle)`, texto `--ink-primary`, `px-2 py-0.5`, `rounded-[2px]`.
* **Highlight Tag (Nota/Estado):** Fondo `--accent-crimson-soft`, borde `1px solid rgba(158, 27, 27, 0.3)`, texto `--accent-crimson`.

### 6.5 Contenedores Multimedia (MinIO & YouTube)
* **Imágenes (Avatares, logos, portadas, capturas):** Siempre envueltas en un marco `1px solid var(--border-subtle)` con relación de aspecto controlada (`aspect-video`, `aspect-square`, `aspect-[3/4]` para portadas de juegos/anime).
* **Videos de YouTube:** Reproductor embebido `aspect-video` dentro de `<HudFrame />`, con cabecera mono minimalista (`MEDIA // VIDEO_DEMO`).

---

## 7. Microinteracciones y Movimiento

* **Filosofía:** Preciso, táctico y sobrio. **Nunca** usar animaciones elásticas (`bounce`) ni efectos exagerados.
* **Duraciones:** `150ms`–`250ms` con curva `cubic-bezier(0.22, 1, 0.36, 1)`.
* **Interacciones clave:**
  * Hover en tarjetas: borde pasa a `--accent-crimson` y la flecha `↗` se mueve `translate(2px, -2px)`.
  * Aparición al hacer scroll: fade-in + desplazamiento vertical muy sutil (`8px`) al entrar en viewport.
  * Modo Edición (al desbloquear el candado): aparece un borde superior sutil en `--accent-crimson` y botones discretos `[ + AGREGAR ]`, `[ EDITAR ]` respetando exactamente el mismo sistema visual.

---

## 8. Reglas Estrictas para Agentes IA (Antigravity)

* **NO** usar degradados morados/azules, sombras difusas gigantes (`shadow-2xl`), ni bordes muy redondeados (`rounded-2xl`, `rounded-full` salvo en nodos de timeline).
* **NO** introducir una cuarta fuente tipográfica.
* **NO** mezclar colores fuera de la paleta definida (excepto dentro de imágenes/portadas subidas por el usuario, como carátulas de videojuegos o capturas de dashboards).
* **SÍ** reutilizar siempre los primitives `<HudFrame />`, `<SectionHeader />`, `<BrushDivider />` y `<TechBadge />` en cualquier nueva página (Portfolio, Juegos, Anime, Música) para que toda la plataforma se sienta parte del mismo universo.
* **SÍ** respetar el contraste mínimo WCAG AA en todos los textos y botones.