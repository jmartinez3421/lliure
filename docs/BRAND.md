# Brand — Lliure

Guía de aplicación de la identidad. La app soporta **dark (por defecto), light y system**;
los tres se prueban con contraste AA (`theme-contrast.test.ts`) y el control vive en Ajustes.

## Concepto

Lliure es movilidad, control corporal y hábitos para quien practica cualquier deporte y
quiere prepararse mejor. Tono deportivo, sereno y preciso. Sin clínica, sin neones, sin
agresividad.

## Tokens (HeroUI v3)

Se sobrescriben los tokens semánticos de HeroUI **después** de importar Tailwind y
`@heroui/styles` (`src/styles/globals.css`). Las reglas están sin capa, así que ganan a
`@layer theme` de HeroUI. Los tokens derivados (`--accent-hover`, `--accent-soft`,
`--surface-hover`, `--*-soft`…) se recalculan solos con las fórmulas `color-mix()` de HeroUI
a partir de los base, por lo que **no** se redefinen.

| Token | Valor | Uso |
| --- | --- | --- |
| `background` | `#0B1416` | Fondo de la app |
| `surface` | `#132125` | Tarjetas / contenido |
| `surface-secondary` | `#1B2D32` | Sobres / fondos secundarios |
| `surface-tertiary` | `#243B42` | Controles neutros / segmentos |
| `foreground` | `#F1F7F6` | Texto principal |
| `muted` | `#A7BCBC` | Texto secundario |
| `accent` | `#65DEC8` | Marca, CTA, navegación activa, foco |
| `accent-foreground` | `#082721` | Texto sobre menta |
| `brand-secondary` | `#B9ADFA` | Acento editorial secundario (movilidad/recorridos/evaluaciones) |
| `success` | `#91D6A3` | Completado |
| `warning` | `#F3C77B` | Modificar / revisar |
| `danger` | `#FF979B` | Detener / destructivo |
| `border` | `#385158` | Separador decorativo |
| `field-border` | `#648087` | Límite visible de controles |

`brand-secondary` se expone además como utilidad con `@theme inline`:
`--color-brand-secondary` → `bg-brand-secondary`, `text-brand-secondary`,
`border-brand-secondary`.

### Tono de respiración guiada

La pantalla del player de respiración tiñe el orbe, el progreso y el halo según
la fase, para seguir el ritmo sin leer. Son tres tonos derivados de la paleta de
marca (no son tokens de estado):

| Token | Valor | Fase |
| --- | --- | --- |
| `--breath-inhale` | `#65DEC8` | Inhalar (menta, `accent`) |
| `--breath-hold` | `#B9ADFA` | Mantener (lavanda, `brand-secondary`) |
| `--breath-exhale` | `#8FB8F0` | Exhalar (azul suave) |

Se aplican sobre un único `--breath-tone` en el contenedor de la sesión; el texto
de la fase (`Inhala`/`Mantén`/`Exhala`) siempre acompaña al color.

## Uso en clases semánticas

```tsx
<div className="min-h-dvh bg-background text-foreground">
  <header className="bg-surface border-b border-border">
    <h1 className="text-foreground">Hoy</h1>
    <p className="text-muted">Check-in, recomendación y plan</p>
  </header>

  {/* CTA principal: menta sólida + texto oscuro */}
  <button className="bg-accent text-accent-foreground rounded-xl px-4 py-3">
    Iniciar rutina
  </button>

  {/* Acción secundaria: superficie neutra */}
  <button className="bg-surface-tertiary text-foreground rounded-xl px-4 py-3">
    Alternativas
  </button>

  {/* Acento editorial secundario (solo movilidad/recorridos/evaluaciones) */}
  <span className="bg-brand-secondary/15 text-brand-secondary rounded-full px-2">
    Movilidad
  </span>
</div>
```

Reglas:

- **85–90 % superficies neutras.** El color se reserva para jerarquía.
- Nada de degradados tras párrafos, glow permanente, sombras coloreadas ni animación
  infinita del logo.
- Estados de seguridad con **texto + icono**, nunca solo color (`SafetyBanner`).
- `border` es separador decorativo; para el límite de un control usa `field-border`.
- Gráficas: combinar color con etiquetas cuando haya varias series.

## Componentes

- `SafetyBanner`: se muestra para `modify` (warning) y `stop` (danger), siempre con
  etiqueta. El estado `ready` **no** pinta banner (la sesión verde habla por sí sola).
- Los visuales de ejercicio son **recursos externos enlazados** (vídeo/artículo): se abren
  fuera de la app y no se redistribuyen imágenes de terceros.
- CTA de inicio de rutina: `Button variant="primary"` (usa `--accent`).
- Navegación inferior activa: icono y etiqueta en `text-accent`.
- Cuadrícula de pestañas (región/método/equipo): región neutra; método en lavanda.
- Reproductor: numerales tabulares (`tabular-nums`), controles estables.

## Tipografía y forma

- `system-ui` (fuente sans existente); base móvil **16 px**; pesos 400/500/600/700.
- «Lliure» sin mayúsculas forzadas.
- Radios: tarjetas **20 px** (`.card`), controles **12 px** (`--radius: 0.5rem` → field ×1.5),
  chips **redondos**. Safe areas y objetivos ≥44 px; `prefers-reduced-motion` respetado.

## Contraste

Pares sólidos de referencia (sRGB, no certifican la UI completa): texto principal 17.21:1,
secundario 8.3:1, CTA 9.71:1, lavanda sobre tarjeta 8.19:1, éxito 9.71:1, aviso 10.43:1,
peligro 7.98:1, límite de control 1.95:1. El límite de control no es suficiente por sí solo
como frontera accesible: por eso `field-border` es más claro que `border`.

## Assets

Marca rediseñada: **figura en movimiento dentro de un arco abierto**, en menta y lavanda
sobre fondo petróleo con degradado radial.

- `public/lliure-icon.svg` — icono de app 1024×1024 con fondo petróleo y esquinas
  redondeadas. Es el **favicon** (`index.html`).
- `public/lliure-icon-square.svg` — el mismo icono **a sangre**, fuente rasterizable.
- `public/lliure-symbol.svg` — símbolo **transparente** recortado a la figura, usado por
  `BrandMark` (se muestra a 28 px).
- `assets/icon-only.svg` — fuente del icono **legado** Android (icono completo redondeado).
- `assets/icon-foreground.svg` — capa frontal del icono adaptativo: el símbolo dentro de la
  zona segura de 108 dp.
- `assets/icon-background.svg` — fondo del icono adaptativo (degradado petróleo).
- `assets/logo.svg` + `assets/logo-dark.svg` — símbolo transparente para los splashes.
- `assets/logo.png` + `assets/logo-dark.png` — rasterizado 1024×1024 que usa
  `@capacitor/assets`.

### Android adaptativo y tonos del sistema

El icono adaptativo combina capas PNG (degradados) con una capa monocroma vectorial:

- `mipmap-anydpi-v26/ic_launcher.xml` y `ic_launcher_round.xml` apuntan a
  `@mipmap/ic_launcher_background`, `@mipmap/ic_launcher_foreground` y
  `@drawable/ic_launcher_monochrome`.
- La capa **`<monochrome>`** permite que Android 13+ aplique los tonos del tema
  (Material You) al icono. La silueta monocroma está en
  `android/app/src/main/res/drawable/ic_launcher_monochrome.xml` y replica el arco y la
  figura en blanco.
- `mipmap-*/ic_launcher_foreground.png` conserva los degradados de la marca y
  `mipmap-*/ic_launcher_background.png` aporta el fondo radial.
- Los PNG `mipmap-*` legacy (`ic_launcher.png` y `ic_launcher_round.png`) son el icono
  completo con fondo, generados desde `assets/icon-only.svg`.

Regeneración:

```bash
bun run assets:generate
bun run icons:layers
```

`assets:generate` crea los iconos legacy y los splashes. `icons:layers` vuelve a generar
las capas adaptativas a 81–432 px (la versión actual de `@capacitor/assets` las deja a
192 px). El comando de assets **sobrescribe** los XML adaptativos: tras ejecutarlo hay que
restaurar `ic_launcher.xml` e `ic_launcher_round.xml` con las referencias `@mipmap/...` y
la línea `<monochrome android:drawable="@drawable/ic_launcher_monochrome" />`. El build
Android compila y publica el APK con estos recursos (`bun run android:debug`).
