---
name: Jason Caballero — Obsidian Dossier
description: Identidad editorial-técnica en carbón mate, hueso y carmesí óxido para un portfolio de Red Team, Telecomunicaciones e Infraestructura.
colors:
  obsidian-canvas: "#0B0B0D"
  charcoal-surface: "#141417"
  graphite-elevated: "#1C1C21"
  slate-hairline: "#2A2A30"
  slate-hairline-strong: "#3D3D46"
  oxblood-wash: "#211011"
  oxblood-border: "#5A201D"
  crimson-signal: "#C83228"
  crimson-hover: "#DF3E33"
  crimson-text: "#E06B62"
  bone-ink: "#F3EFEA"
  stone-ink: "#A6A29B"
  ash-muted: "#75716B"
  paper-surface: "#EDE9E2"
  paper-elevated: "#E3DED4"
  paper-hairline: "#D2CCC2"
  ink-on-paper: "#141417"
  stone-on-paper: "#4A4742"
  status-verified: "#3D9A6D"
typography:
  display:
    fontFamily: "Schibsted Grotesk, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(2.75rem, 6vw, 5.25rem)"
    fontWeight: 700
    lineHeight: 0.98
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Schibsted Grotesk, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(1.85rem, 3.2vw, 2.85rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Schibsted Grotesk, system-ui, -apple-system, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Schibsted Grotesk, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "-0.005em"
  body-sm:
    fontFamily: "Schibsted Grotesk, system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  mono-spec:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
    fontFeature: "'tnum' 1, 'zero' 1"
  mono-meta:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.02em"
    fontFeature: "'tnum' 1"
rounded:
  none: "0px"
  xs: "4px"
  sm: "6px"
  md: "10px"
  lg: "14px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  2xl: "64px"
  section: "clamp(4.5rem, 9vw, 8rem)"
components:
  button-primary:
    backgroundColor: "{colors.crimson-signal}"
    textColor: "{colors.bone-ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "12px 22px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.crimson-hover}"
    textColor: "{colors.bone-ink}"
  button-secondary:
    backgroundColor: "{colors.charcoal-surface}"
    textColor: "{colors.bone-ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "12px 20px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.graphite-elevated}"
    textColor: "{colors.bone-ink}"
  header-bar:
    backgroundColor: "{colors.obsidian-canvas}"
    textColor: "{colors.bone-ink}"
    height: "64px"
    padding: "0px 24px"
  project-card:
    backgroundColor: "{colors.charcoal-surface}"
    textColor: "{colors.bone-ink}"
    rounded: "{rounded.md}"
    padding: "24px"
  instrument-panel:
    backgroundColor: "{colors.charcoal-surface}"
    textColor: "{colors.bone-ink}"
    rounded: "{rounded.md}"
    padding: "24px"
  credential-card-light:
    backgroundColor: "{colors.paper-surface}"
    textColor: "{colors.ink-on-paper}"
    rounded: "{rounded.sm}"
    padding: "20px"
  input-field:
    backgroundColor: "{colors.obsidian-canvas}"
    textColor: "{colors.bone-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "12px 14px"
    height: "46px"
  dialog-surface:
    backgroundColor: "{colors.charcoal-surface}"
    textColor: "{colors.bone-ink}"
    rounded: "{rounded.lg}"
    padding: "24px"
---

# DESIGN.md — Jason Caballero (Obsidian Dossier)

## Overview

**Creative North Star:** **Obsidian Dossier** — una arquitectura editorial-técnica sobria, precisa y autoritaria para un ingeniero en **Red Team, Telecomunicaciones e Infraestructura**. El portfolio debe sentirse como el dossier de una firma independiente de ingeniería e infraestructura crítica, nunca como una plantilla "cyberpunk gamer" generada por IA.

**Modo de superficie:** `Experience` (el trabajo técnico, la arquitectura y las credenciales lideran; el cromo decorativo retrocede) en equilibrio con `Persuade` (facilitar que reclutadores y clientes técnicos comprendan rápidamente capacidades, proyectos verificables y medios de contacto).

**Síntesis de referencias reales:**
- **United Carriers (`unitedcarriers.com`)**: grilla arquitectónica rígida y calculada, equilibrio asimétrico con aire generoso, encabezados neo-grotescos de alto impacto con tracking ajustado y módulos de contenido limpios que ordenan información compleja sin ruido visual.
- **Griffin (`griffin.com`)**: autoridad institucional + rigor de ingeniería; superficies oscuras mate con tinta marfil cálida, acento cromático quirúrgico (sin neones), alternancia deliberada de bandas tonales (oscuro técnico vs. contraste mineral claro) y foco en artefactos reales de producto/arquitectura en vez de decoración.
- **Spade (`spade.com`)**: narrativa visual basada en *mostrar en lugar de prometer*; tipografía técnica clara que reserva el monoespaciado para datos reales (no adornos), paleta mineral profunda y **un único momento interactivo memorable** donde la telemetría cruda se organiza en señal estructurada.

**Anti-referencia explícita (el diseño anterior):** Se descarta por completo el lenguaje visual previo del portfolio: cursor falso con trail DOM, canvas permanente de nodos/circuitos, texto glitch, scanlines, glows gigantes con `blur`, glassmorphism omnipresente, tarjetas con tilt 3D, barra inferior flotante tipo dock, colores arcoíris distintos para cada tarjeta y encabezados con prefijos `01. //`.

---

## Colors

Paleta construida sobre **negro carbón mate, grafito arquitectónico, hueso cálido y rojo carmesí óxido** (sin rojo neón `#ff2a2a`, sin negro puro `#000000` ni fondos azulados).

**Regla de proporción 90 / 8 / 2:**
- **90% Superficies y estructura**: `obsidian-canvas` (`#0B0B0D`), `charcoal-surface` (`#141417`), `graphite-elevated` (`#1C1C21`) y líneas de 1px `slate-hairline` (`#2A2A30`).
- **8% Tinta y contraste editorial**: `bone-ink` (`#F3EFEA`) para titulares y foco, `stone-ink` (`#A6A29B`) para cuerpo de texto y `ash-muted` (`#75716B`) para metadatos secundarios.
- **2% Acento rojizo quirúrgico**: `crimson-signal` (`#C83228`) reservado para el CTA principal, el indicador activo actual y acentos funcionales puntuales; `crimson-text` (`#E06B62`) para enlaces/énfasis inline sobre fondo oscuro; `oxblood-wash` (`#211011`) y `oxblood-border` (`#5A201D`) para estados activos o la banda del instrumento técnico.

**Banda de contraste editorial (inspirada en Griffin y United Carriers):**
- La sección de **Certificaciones, Reconocimientos y Formación** utiliza `paper-surface` (`#EDE9E2`) con `ink-on-paper` (`#141417`), `stone-on-paper` (`#4A4742`) y bordes `paper-hairline` (`#D2CCC2`).
- **Por qué existe:** rompe la monotonía de un túnel 100% negro y permite que los diplomas físicos escaneados, insignias oficiales de Cisco/Credly y logos institucionales (UGB, Academia Europea) vivan de forma orgánica sobre papel mineral sin recuadros blancos pegados a la fuerza ni marcos neón.

**Accesibilidad de contraste verificada (WCAG AA mínimo 4.5:1):**
- `bone-ink` (`#F3EFEA`) sobre `obsidian-canvas` (`#0B0B0D`) → ~17.1:1 (AAA).
- `stone-ink` (`#A6A29B`) sobre `charcoal-surface` (`#141417`) → ~7.1:1 (AAA).
- `crimson-text` (`#E06B62`) sobre `obsidian-canvas` (`#0B0B0D`) → ~6.0:1 (AA+).
- `bone-ink` (`#F3EFEA`) sobre `crimson-signal` (`#C83228`) → ~5.1:1 (AA).
- `ink-on-paper` (`#141417`) sobre `paper-surface` (`#EDE9E2`) → ~15.4:1 (AAA).
- `status-verified` (`#3D9A6D`) se usa únicamente en un punto de estado de 6px junto a texto legible, nunca como texto pequeño aislado sobre fondo claro.

---

## Typography

Sistema estricto de **2 familias tipográficas** cargadas mediante un único `<link>` en `<head>` con `display=swap` (prohibido usar `@import` dentro de CSS y prohibido cargar una tercera fuente decorativa como `Share Tech Mono`).

1. **Primaria (Display + UI + Cuerpo): `Schibsted Grotesk`** (pesos `400`, `500`, `600`, `700`).
   - Neo-grotesca editorial-industrial (Bakken & Bæck). En tamaños grandes (`display` y `headline`) funciona como arquitectura visual gracias a su tracking negativo (`-0.035em` / `-0.025em`) y `line-height` compacto (`0.98`–`1.08`).
   - En cuerpo (`16px` / `1.65`) ofrece lectura descansada con ancho máximo estricto de `62ch`–`72ch` (siempre `< 80ch`).
2. **Técnica (Datos reales): `JetBrains Mono`** (pesos `400`, `500`, `font-variant-numeric: tabular-nums`).
   - Reservada **exclusivamente** para datos técnicos auténticos: puertos, CIDR/VLANs, IDs de Credly, fechas tabulares (`2024–2025`), stacks técnicos en etiquetas sobrias y salidas del Inspector Técnico.
   - **Prohibido** usarla para párrafos, botones principales, placeholders de formulario o etiquetas decorativas encima de cada título.

**Reglas tipográficas obligatorias:**
- **Sentence case siempre** en titulares, navegación, botones y filtros ("Ver proyectos", "Descargar CV", "Experiencia", "Certificaciones"). Nada de `ALL CAPS` con tracking exagerado como muletilla.
- **Sin resaltados gratuitos**: prohibido colorear una palabra en rojo dentro de cada `<h1>`/`<h2>` o aplicar gradientes de texto.
- **Idioma 100% consistente**: español técnico claro en toda la interfaz (títulos, navegación, labels, mensajes de estado), reservando términos en inglés únicamente para nombres propios o estándares técnicos (Red Team, Proxmox VE, OSINT, Cisco IOS, KVM/LXC).

---

## Layout

Arquitectura basada en una **grilla modular de 12 columnas** con contención clara (`max-width: 1280px`, gutters de `24px` en desktop y `16px` en móvil) y **alineación izquierda como norma** (nada de centrar todos los bloques uno debajo del otro).

```text
+-------------------------------------------------------------------+
| Header sticky (64px)   Jason Caballero     Proyectos ... [CV]     |
+-------------------------------------------------------------------+
| Hero asimétrico (12 cols — inspirado en United Carriers)          |
| [6 cols: Titular + propuesta + CTAs] [6 cols: Globo de red 3D     |
|                                       interactivo + pausa WCAG]   |
+-------------------------------------------------------------------+
| Franja Puente Editorial (inspirada en Spade)                      |
| [Declaración técnica de 2-3 líneas con revelado progresivo scroll]|
+-------------------------------------------------------------------+
| Banda Proyectos (oscuro #0B0B0D — estable y sobria)               |
| [Caso destacado 12 cols: DragonFly] + [Grilla modular 2 cols]     |
+-------------------------------------------------------------------+
| Banda Capacidades — Stack Sándwich Sticky (Griffin + Spade)       |
| [5 cols: Capas 01–05 scroll + salto] [7 cols sticky: 5 placas     |
|                                       apilables + instrumentos]   |
| [Franja inferior: Matriz estática de herramientas base]           |
+-------------------------------------------------------------------+
| Banda Perfil y Experiencia (oscuro #0B0B0D)                       |
| [4 cols sticky: Retrato jason.webp + ficha] [8 cols: Trayectoria] |
+-------------------------------------------------------------------+
| Banda Credenciales, Premios y Formación (contraste #EDE9E2)       |
| [Galería diplomas -> <dialog>] + [Cisco Credly] + [Formación]     |
+-------------------------------------------------------------------+
| Footer + Contacto (oscuro #0B0B0D)                                |
| [4 cols: Propuesta] [3 cols: Canales] [5 cols: Formspree]         |
+-------------------------------------------------------------------+
```

**Principios espaciales:**
- **Respiración real**: separación generosa entre bandas (`clamp(4.5rem, 9vw, 8rem)`) y separación estructural con líneas finas de `1px solid` (`slate-hairline` o `paper-hairline`) en lugar de divisores con gradiente brillante.
- **Viewport seguro**: prohibido usar `h-screen`; usar `min-h-dvh` y `env(safe-area-inset-*)` donde aplique.
- **Responsive progresivo**: breakpoints `640px`, `768px`, `1024px`, `1280px`. El diseño debe ser intachable desde `320px` (móvil compacto) hasta `1920px+` sin overflow horizontal ni trucos frágiles.

---

## Elevation & Depth

**Filosofía: Arquitectura plana con capas tonales y hairlines de 1px** (cero sombras difusas de color, cero glows neón, cero `backdrop-filter` decorativo sobre tarjetas).

- **Nivel 0 (Base):** `obsidian-canvas` (`#0B0B0D`) o `paper-surface` (`#EDE9E2`).
- **Nivel 1 (Contenedor / Panel):** `charcoal-surface` (`#141417`) con borde `1px solid #2A2A30` (en banda clara: `paper-elevated` `#E3DED4` con `1px solid #D2CCC2`).
- **Nivel 2 (Interactivo / Hover / Activo):** `graphite-elevated` (`#1C1C21`) con borde `1px solid #3D3D46` (o `oxblood-wash` `#211011` + `oxblood-border` `#5A201D` para el elemento seleccionado).
- **Nivel 3 (Overlay / Modal nativo `<dialog>`):** `charcoal-surface` (`#141417`), borde `1px solid #3D3D46`, sombra neutra contenida (`0 24px 64px rgba(0, 0, 0, 0.65)`) y `::backdrop` oscuro semitransparente (`rgba(6, 6, 8, 0.82)`).

**Movimiento y microinteracciones (presupuesto estricto — Dirección 1 «Arquitectura Viva»):**
- **Tres momentos vivos con enfoque espacial separado** (Proyectos, Credenciales y Contacto permanecen serenos para dar contraste):
  1. **Globo interactivo de red en el Hero** (United Carriers): Canvas 2D ortográfico propio (0 dependencias), rotación automática continua (desacelerada suavemente en `prefers-reduced-motion`), 12 arcos carmesí globales anclados en Usulután (`13.34°N, 88.44°W`), arrastre con inercia (`touch-action: pan-y` en móvil) y pausa automática fuera de viewport (`IntersectionObserver`).
  2. **Revelado progresivo de texto al scroll sobre fondo fijo** (Spade): 1 sola franja puente editorial entre Hero y Proyectos con fotografía arquitectónica oscura (`img/infra-backdrop.webp`), `background-attachment: fixed` en desktop y `scroll` táctil seguro en móvil/tablet.
  3. **Stack "sándwich" sticky de 5 capas en Capacidades** (Griffin + Spade): placas físicas que se apilan al bajar y se retiran al subir, sincronizadas con mini-instrumentos SVG y salto directo por teclado/clic, degradando a selector compacto en móvil (`< 1024px`).
- **Curva estándar:** `cubic-bezier(0.23, 1, 0.32, 1)` (ease-out rápido y físico); duraciones `150ms`–`240ms` para controles UI, máximo `280ms` para `<dialog>`.
- **Propiedades permitidas:** únicamente `transform` (`translate3d`/`scale`), `opacity` y cambios discretos de `border-color`/`background-color` (prohibido `transition: all` y prohibidas lecturas de layout en bucle de scroll).
- **Gating obligatorio:** efectos de hover dentro de `@media (hover: hover) and (pointer: fine)`; soporte estricto para `@media (prefers-reduced-motion: reduce)` (globo estático arrastrable manualmente, texto puente a opacidad 1, cambio de capas sin desplazamientos).

---

## Shapes

Geometría controlada y austera (ni brutalismo de `0px` rígido en todo, ni burbujas excesivas `rounded-2xl` en cada bloque):
- **Controles, inputs, botones y etiquetas técnicas:** `6px` (`--radius-sm`).
- **Tarjetas de proyecto y paneles del instrumento:** `10px` (`--radius-md`).
- **Modales (`<dialog>`) y contenedor de retrato principal:** `14px` (`--radius-lg`).
- **Indicadores de estado (dot de 6px):** `9999px` (`--radius-full`).
- **Sin badges flotantes sobre fotografías:** las categorías y premios viven en la ficha estructurada de la tarjeta, dejando las imágenes limpias y sin ruido superpuesto.

---

## Components

### Header arquitectónico (`<header>`)
- Fijo/sticky arriba (`height: 64px`), fondo `obsidian-canvas` (`rgba(11, 11, 13, 0.92)`), borde inferior `1px solid #2A2A30`.
- Izquierda: marca tipográfica limpia (`Jason Caballero`) en `Schibsted Grotesk` 600.
- Centro/Derecha: 5 enlaces sobrios en sentence case (`Proyectos`, `Capacidades`, `Experiencia`, `Credenciales`, `Contacto`) + botón secundario `Descargar CV`.
- Móvil (`< 768px`): botón de menú con `aria-expanded` que abre un panel/dialog accesible a pantalla limpia (se elimina la barra dock inferior).

### Botones (`button-primary`, `button-secondary`)
- Altura mínima táctil `44px`, sin iconos redundantes ni flechas `→` pegadas a cada texto.
- Primario: sólido `crimson-signal` (`#C83228`) con texto `bone-ink`; hover en `crimson-hover` (`#DF3E33`) sin `box-shadow` neón.
- Secundario: `charcoal-surface` con borde `1px solid #2A2A30`; hover en `graphite-elevated` y borde `#3D3D46`.
- Foco visible universal: `outline: 2px solid #E06B62; outline-offset: 2px;` en `:focus-visible`.

### Tarjetas de proyecto (Caso destacado + Grilla modular)
- **Caso principal (DragonFly System):** ancho completo 12 columnas (imagen en relación `16:10` sin gradientes superpuestos + columna editorial con problema, arquitectura, stack en texto mono sobrio y enlace directo a GitHub).
- **Resto de proyectos (Soranin, REI Hub, ServoPipe, FiExpress, HandTalk):** grilla limpia de 2 columnas en desktop (`1` en móvil), misma familia cromática carbón + borde `1px`, etiqueta de categoría discreta (sin 6 colores distintos) y reconocimiento integrado con sobriedad ("2.º lugar FLIA UGB").
- **Filtros:** botones segmentados con estado activo `oxblood-wash` + `oxblood-border` y `aria-pressed`.

### Inspector Técnico — Stack "Sándwich" Sticky (Artefacto firma — Griffin + Spade)
- Evoluciona los tabs planos a una experiencia narrativa de **5 capas reales de infraestructura** ordenadas de base física a seguridad: `01 Hardware e IoT` → `02 Telecomunicaciones Cisco` → `03 Virtualización Proxmox VE` → `04 Bases de Datos Relacionales` → `05 Red Team y Defensa`.
- **Desktop (`>= 1024px`):** columna izquierda (5 cols) con controles sticky de salto directo (`01–05`) y 5 bloques `<dl>` narrativos; columna derecha (7 cols, `position: sticky`) con las 5 placas apilables tipo sándwich (al bajar se posan unas sobre otras; al subir se retiran) integrando un mini-instrumento técnico SVG por capa.
- **Móvil (`< 1024px`):** selector táctil compacto de 5 capas sin secuestrar el scroll vertical.
- Debajo del bloque sándwich se conserva la cuadrícula estática y escaneable de herramientas base.

### Banda de Credenciales y Premios (sobre `paper-surface`)
- **Rutas Cisco / Credly:** tarjetas limpias sobre `paper-elevated` con insignia oficial sin glow, progreso numérico claro (`4 / 5 módulos` con barra sobria en `crimson-signal`), hash de verificación en `JetBrains Mono` y enlace directo a Credly.
- **Reconocimientos y diplomas:** lista/galería limpia de los 4 premios (`FLIA 2026`, `CONINFO 2026`, `FLIA 2025 ×2`) con vista previa nítida del diploma en marco fino `paper-hairline` que abre un **`<dialog>` nativo** en alta resolución con navegación por teclado (`←`, `→`, `Esc`) y botón cerrar accesible.
- **Formación académica:** 3 filas estructuradas con logos institucionales integrados limpiamente sobre la superficie clara.

### Formulario de contacto (Formspree)
- `<label>` explícito y visible encima de cada campo (prohibido depender solo de `placeholder`).
- Inputs de mínimo `46px` de altura y `16px` de fuente (sin auto-zoom en iOS), jamás bloquear `paste`.
- Validación y confirmación **inline** en una región `aria-live="polite"` dentro del formulario (eliminando por completo `window.alert()`).

---

## Do's and Don'ts

| Hacer (Do) | Evitar (Don't) |
| :--- | :--- |
| Usar **negro carbón mate + hueso + carmesí óxido** con proporción estricta 90/8/2. | Usar rojo neón `#ff2a2a`, glows difusos (`box-shadow` rojo/amarillo/cian) o 6 colores arcoíris por proyecto. |
| Usar **alineación izquierda**, grilla arquitectónica de 12 columnas y hairlines de `1px`. | Centrar todas las secciones en pila simétrica con prefijos `01. //`, `02. //` o divisores brillantes. |
| Concentrar la audacia en el **Inspector Técnico** (Spade) y la **banda mineral clara** (Griffin/United Carriers). | Acumular cursor falso, canvas PCB, glitch, scanlines, 3D tilt, typewriter infinito y marquee. |
| Escribir en **sentence case** y español consistente, reservando `JetBrains Mono` para datos técnicos reales. | Usar `ALL CAPS` con tracking exagerado, puntos medios decorativos (`A · B · C`), flechas `→` en todo o resaltar una palabra en rojo por titular. |
| Usar primitivos nativos modernos (`<dialog>`, `:focus-visible`, `min-h-dvh`, CSS-first Tailwind v4) y animaciones `< 250ms` solo en GPU. | Usar `div` como modal, `alert()` para feedback, `transition: all`, `@import` en CSS o `cdn.tailwindcss.com` en producción. |
| Optimizar todas las imágenes (`WebP/AVIF`, `< 250 KB`, `width`/`height` explícitos) para LCP rápido y CLS = 0. | Cargar PNG/JPG de 2–5 MB sin dimensiones ni estrategia de carga. |
