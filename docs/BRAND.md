# Brand — Lliure

Guía de aplicación de la identidad (v2, ADR 0039). La app sigue el **tema del
sistema** por defecto y permite elegir `light`/`dark` en Ajustes; los tres se prueban
con contraste AA (`theme-contrast.test.ts`).

## Concepto

Lliure es movilidad, control corporal y hábitos para quien practica cualquier deporte y
quiere prepararse mejor. Tono deportivo, sereno y preciso. Sin clínica, sin neones, sin
agresividad.

El lenguaje visual es **silencioso**: superficies neutras, un solo acento, tipografía
como jerarquía y una única acción primaria por pantalla. El color no decora: ordena.

## Tokens (HeroUI v3)

Se sobrescriben los tokens semánticos de HeroUI **después** de importar Tailwind y
`@heroui/styles` (`src/styles/lliure-theme.css`). Las reglas están sin capa, así que ganan
a `@layer theme` de HeroUI. Los tokens derivados (`--accent-hover`, `--accent-soft`,
`--surface-hover`, `--*-soft`…) se recalculan solos con las fórmulas `color-mix()` de
HeroUI a partir de los base, por lo que **no** se redefinen.

| Token | Claro | Oscuro | Uso |
| --- | --- | --- | --- |
| `background` | `#F5F6F5` | `#0C1315` | Fondo de la app |
| `surface` | `#FFFFFF` | `#131D1F` | Tarjetas, cápsula, filas |
| `surface-secondary` | `#EEF0EF` | `#1A2426` | Chips, segmentos |
| `surface-tertiary` | `#E3E7E6` | `#213032` | Controles neutros |
| `foreground` | `#10191A` | `#EEF4F3` | Texto principal |
| `muted` | `#5E6B6D` | `#94A6A5` | Texto secundario |
| `accent` | `#0D5F51` | `#65DEC8` | Marca, CTA, foco |
| `accent-foreground` | `#FFFFFF` | `#06211C` | Texto sobre el acento |
| `brand-secondary` | `#5B4FB0` | `#B9ADFA` | Etiquetas de método (editorial) |
| `success` | `#1B6B3A` | `#8FD6A2` | Completado |
| `warning` | `#7A5200` | `#F3C77B` | Modificar / revisar |
| `danger` | `#A3241D` | `#FF9A9D` | Detener / destructivo |
| `border` | `#E3E7E6` | `#223133` | Separador decorativo (hairline) |
| `field-border` | `#7E8B8A` | `#5A6E71` | Límite visible de controles (≥3:1) |
| `nav-active` | `#0D1416` | `#050A0B` | Círculo del ítem activo del nav |

`brand-secondary` y `nav-active` se exponen como utilidades con `@theme inline`
(`bg-brand-secondary`, `bg-nav-active`, `text-nav-active-foreground`…).

### Juego (ADR 0041)

| Token | Claro | Oscuro | Uso |
| --- | --- | --- | --- |
| `xp-amber` | `#7D5000` | `#F2B84B` | XP, nivel, insignias conseguidas |
| `streak-ember` | `#A63C0F` | `#FF9166` | Racha |
| `frost-crystal` | `#1D5F8C` | `#8CCBF2` | Cristales y escudos |
| `wellness-aurora` | `#7A3F9E` | `#D3A9F5` | Sección Calma |

Tiñen iconos, texto corto y rellenos de progreso, siempre con número o texto al lado.
Nunca sustituyen al acento en la acción primaria.

### Floki (ADR 0043)

Lobo siberiano dibujado a partir de un perro real: blanco crema, con gorro gris, franja blanca
de la frente al hocico y banda oscura del ojo a la oreja; silla casi negra en el lomo con una
franja clara tras el hombro; cola blanca y enroscada de base oscura; ojos marrones, orejas
rosadas de canto fino y media sonrisa. Al celebrar saca la lengua. Sin arnés ni collar.
Colores `--floki-*` en `globals.css`, solo para el dibujo. Contorno oscuro continuo y
extremidades lejanas más oscuras. Expresiones: `smirk-rebel`, `focused`, `zen-closed`,
`effort`, `howl-happy`, `sleepy` y `wink`.

### Tono de respiración guiada

El reproductor de Calma tiñe la fase, el progreso y el halo de Floki según
la fase, para seguir el ritmo sin leer. Son tres tonos derivados de la paleta de
marca (no son tokens de estado):

| Token | Fase |
| --- | --- |
| `--breath-inhale` | Inhalar (acento) |
| `--breath-hold` | Mantener (lavanda) |
| `--breath-exhale` | Exhalar (azul suave) |

Se aplican sobre un único `--breath-tone` en el contenedor de la sesión; el texto
de la fase (`Inhala`/`Mantén`/`Exhala`) siempre acompaña al color.

## Reglas

- **Sin degradados** en superficies, CTA ni navegación. Los degradados de marca viven
  solo en el icono de app.
- Sin halo de fondo, sin sombras coloreadas, sin animación infinita.
- **85–90 % superficies neutras.** El acento se reserva a la acción primaria y al foco.
- Estados de seguridad con **texto + icono**, nunca solo color (`SafetyBanner`), y
  siempre fuera de hojas o diálogos.
- `border` es separador decorativo; para el límite de un control se usa `field-border`.
- Gráficas: combinar color con etiquetas cuando haya varias series.

- **Relieve**: solo en la acción principal (`TactileButton`), con un canto sólido de 3 px
  que se hunde al pulsar. Vibra y suena según Ajustes.
  Suenan las acciones principales y las recompensas, nunca la navegación (ADR 0048).

## Navegación inferior

Cápsula flotante **centrada, con el ancho justo de los cuatro botones** (mínimo 56 px
por ítem), **64 px** de alto, radio completo, `bg-surface/90` + `backdrop-blur` y borde
hairline. El indicador activo ocupa el ancho del ítem, de modo que en los extremos su
radio queda concéntrico con el de la cápsula.

- Cuatro destinos con **etiqueta siempre visible** (icono 22 px + texto 10 px).
- Activo: círculo de tinta (`nav-active`) de 56 px con icono y texto blancos. El
  acento no se usa aquí, para no competir con el CTA.
- Sin orbe ni botón flotante adicional.
- Área táctil mínima de 56 px por ítem.

## Patrones de pantalla

- **Cabecera**: `ScreenHeader` (h1 de 26 px, descripción opcional y una acción). La
  marca no se repite en cada pantalla.
- **Búsqueda**: `SearchField` redondo de 44 px, icono a la izquierda y botón de
  limpiar. Una sola línea, ancho completo y padding interior equilibrado.
- **Filtros**: resumen a la izquierda («2 filtros · Cadera y aductores» + «Limpiar») y
  botón `Filtros` a la derecha con contador. Los filtros viven en una hoja inferior
  (`Drawer` con `placement="bottom"`) con pastillas y pie fijo («Limpiar» / «Ver N»).
  El filtrado es en vivo. El constructor de rutinas reutiliza el patrón.
- **Constructor de rutinas**: buscador y filtros de ejercicios en hoja inferior; los
  resultados y los elementos de la rutina son superficies `bg-surface` redondeadas sin
  borde, con acciones circulares. El descanso sale del perfil (no se prescribe por
  elemento) y no se pide tempo ni RPE.
- **Controles**: `Select`, `TextField`, `TextArea` y `NumberInput` comparten
  `fieldBaseClassName` (radio 12 px, `field-border`, fondo `surface`, padding y foco);
  el `Select` añade una flecha triangular rellena con el mismo margen interior que el
  texto. Las tarjetas y bloques del onboarding usan superficies redondeadas sin borde.
- **Listas**: rutinas y ejercicios usan tarjetas compactas (`bg-surface`, radio 16 px,
  padding 14 px y 8 px de separación) con la acción final fuera del enlace. `ListRow`
  ofrece `variant="card"` para esas listas y mantiene `row` (separador + chevron) para
  accesos secundarios de Hoy.
- **Etiquetas**: `Tag` (`neutral`, `accent`, `secondary`) para regiones, método y estado.
- **Senda**: Floki con su comentario, los cuatro chips del check-in y dos tarjetas
  (movimiento y Calma). Solo la de movimiento lleva la acción primaria. El detalle
  (motivos, ejercicios, alternativas) se abre en una hoja inferior.

## Tipografía y forma

- `system-ui`; base móvil **16 px**; pesos 400/500/600/700.
- «Lliure» sin mayúsculas forzadas.
- Radios: tarjetas **18 px** (`.card`), controles **12 px** (`--radius: 0.5rem` →
  field ×1.5), chips y cápsula redondos.
- Safe areas vía `--app-safe-*`; objetivos táctiles ≥44 px; `prefers-reduced-motion` y el
  ajuste `reducedMotion` se respetan.

## Contraste

`src/tests/theme-contrast.test.ts` verifica los pares de referencia en ambos temas:
texto principal ≥16:1, secundario ≥5:1, acento ≥7:1 sobre fondo, texto sobre acento
≥7:1 y límite de control ≥3:1. Si cambian los hex del CSS, deben actualizarse en el test.

## Assets

Marca: **figura en movimiento dentro de un arco abierto**, menta y lavanda sobre fondo
petróleo con degradado radial.

- `public/lliure-icon.svg` — icono de app 1024×1024. Es el **favicon** (`index.html`).
- `public/lliure-icon-square.svg` — el mismo icono **a sangre**, fuente rasterizable.
- `public/lliure-symbol.svg` — símbolo **transparente**, usado a 28 px donde haga falta.
- `assets/icon-only.svg` — fuente del icono **legado** Android.
- `assets/icon-foreground.svg` / `assets/icon-background.svg` — capas del icono adaptativo.
- `assets/logo.svg` + `assets/logo-dark.svg` — símbolo para los splashes.

**Limitación conocida:** los assets de splash e icono siguen en petróleo aunque el tema
por defecto sea claro; se regenerarán cuando se revise la identidad del icono.

### Android adaptativo y tonos del sistema

El icono adaptativo combina capas PNG (degradados) con una capa monocroma vectorial:

- `mipmap-anydpi-v26/ic_launcher.xml` y `ic_launcher_round.xml` apuntan a
  `@mipmap/ic_launcher_background`, `@mipmap/ic_launcher_foreground` y
  `@drawable/ic_launcher_monochrome`.
- La capa **`<monochrome>`** permite que Android 13+ aplique los tonos del tema
  (Material You) al icono.
- Los PNG `mipmap-*` legacy son el icono completo con fondo, generados desde
  `assets/icon-only.svg`.

Regeneración:

```bash
bun run assets:generate
bun run icons:layers
```

El comando de assets **sobrescribe** los XML adaptativos: tras ejecutarlo hay que
restaurar `ic_launcher.xml` e `ic_launcher_round.xml` con las referencias `@mipmap/...` y
la línea `<monochrome android:drawable="@drawable/ic_launcher_monochrome" />`.
