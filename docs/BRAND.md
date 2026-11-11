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

Marca rediseñada (L curva + arco de movimiento + punto de avance):

- `public/lliure-icon.svg` — icono de marca 1024×1024 con fondo petróleo y degradados suaves.
  Es el **favicon** (`index.html`).
- `public/lliure-symbol.svg` — símbolo **transparente** derivado, usado por `BrandMark`.
- `public/lliure-icon-square.svg` — derivado **cuadrado a sangre**, fuente rasterizable.
- `assets/logo.svg` + `assets/logo-dark.svg` — marca transparente para el pipeline.
- `assets/logo.png` + `assets/logo-dark.png` — rasterizado 1024×1024 que usa
  `@capacitor/assets`.

### Android adaptativo y tonos del sistema

La app usa un icono adaptativo **vectorial**:

- `mipmap-anydpi-v26/ic_launcher.xml` y `ic_launcher_round.xml` apuntan a
  `@drawable/ic_launcher_foreground`, `@color/ic_launcher_background` y
  `@drawable/ic_launcher_monochrome`.
- La capa **`<monochrome>`** permite que Android 13+ aplique los colores del tema
  (Material You) al icono. La silueta monocroma está en
  `android/app/src/main/res/drawable/ic_launcher_monochrome.xml`.
- `ic_launcher_foreground.xml` mantiene la L, el arco y el punto con la paleta de marca;
  el fondo es `#0B1416`.
- Los PNG `mipmap-*` son el icono legado (con fondo) y el redondo.

Regeneración:

```bash
bun run assets:generate
```

Ese comando puede sobrescribir los XML adaptativos. Después hay que volver a añadir
`<monochrome android:drawable="@drawable/ic_launcher_monochrome" />` en
`ic_launcher.xml` e `ic_launcher_round.xml`. El build Android compila y publica el APK
con estos recursos (`bun run android:debug`).
