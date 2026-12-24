# Brand — Lliure

Guía de aplicación de la identidad (v3, ADR 0050). La app sigue el **tema del
sistema** por defecto y permite elegir `light`/`dark` en Ajustes; los tres se prueban
con contraste AA (`theme-contrast.test.ts`).

## Concepto

Lliure es movilidad, control corporal y hábitos para quien practica cualquier deporte y
quiere prepararse mejor. Tono socarrón, cercano y preciso. Sin clínica, sin presión, sin
agresividad.

El lenguaje visual son **territorios de color**: bloques sólidos y saturados con relieve,
titulares redondos y grandes, y Floki en escena. El color orienta (dónde estás, qué tipo
de contenido es) y hay una única acción primaria por pantalla.

## Tokens (HeroUI v3)

Se sobrescriben los tokens semánticos de HeroUI **después** de importar Tailwind y
`@heroui/styles` (`src/styles/lliure-theme.css`). Las reglas están sin capa, así que ganan
a `@layer theme` de HeroUI. Los tokens derivados (`--accent-hover`, `--accent-soft`,
`--surface-hover`, `--*-soft`…) se recalculan solos con las fórmulas `color-mix()` de
HeroUI a partir de los base, por lo que **no** se redefinen.

| Token | Claro | Oscuro | Uso |
| --- | --- | --- | --- |
| `background` | `#F3F7F6` | `#0D171A` | Fondo de la app |
| `surface` | `#FFFFFF` | `#17242A` | Tarjetas, cápsula, filas |
| `surface-secondary` | `#E9EFED` | `#1F2F35` | Chips, segmentos |
| `surface-tertiary` | `#DFE7E4` | `#2A3D44` | Controles neutros |
| `foreground` | `#10191A` | `#EEF4F3` | Texto principal |
| `muted` | `#566466` | `#A3B5B6` | Texto secundario |
| `accent` | `#08705D` | `#5FE0C8` | Marca, CTA, foco |
| `accent-foreground` | `#FFFFFF` | `#06211C` | Texto sobre el acento |
| `brand-secondary` | `#5B4FB0` | `#B9ADFA` | Etiquetas de método (editorial) |
| `success` | `#1B6B3A` | `#8FD6A2` | Completado |
| `warning` | `#7A5200` | `#F3C77B` | Modificar / revisar |
| `danger` | `#A3241D` | `#FF9A9D` | Detener / destructivo |
| `border` | `#DBE4E1` | `#2A3D44` | Borde decorativo de 2 px |
| `field-border` | `#74817F` | `#6D8388` | Límite visible de controles (≥3:1) |
| `edge` | `#CBD7D3` | `#0A1215` | Canto de las superficies neutras |

`brand-secondary` y los tonos se exponen como utilidades con `@theme inline`.

### Juego (ADR 0041)

| Token | Claro | Oscuro | Uso |
| --- | --- | --- | --- |
| `xp-amber` | `#7D5000` | `#FFC94D` | XP, nivel, insignias conseguidas |
| `streak-ember` | `#A63C0F` | `#FF9A70` | Racha |
| `frost-crystal` | `#1D5F8C` | `#8CCBF2` | Cristales y escudos |
| `wellness-aurora` | `#6D3FBF` | `#D0B0FF` | Sección Calma |
| `berry` | `#A8275A` | `#FF9CC0` | Combate, cuello |

Son la versión para **texto** de cada tono sobre superficies neutras, siempre con número
o texto al lado.

### Tonos (ADR 0050)

Iguales en claro y oscuro. La clase `tone-*` fija el tono y dentro se usan `bg-tone`,
`text-tone-ink`, `text-tone-text`, `bg-tone-soft`, `bg-tone-paper`, `text-tone-deep`.

| Tono | Relleno | Texto | Canto | Dónde |
| --- | --- | --- | --- | --- |
| `mint` | `#007F5F` | blanco | `#00533E` | Senda, movilidad, cadera |
| `aurora` | `#7B4FD6` | blanco | `#5230A0` | Calma, noche, hombro |
| `glacier` | `#1F6FD0` | blanco | `#144C91` | Explorar, recuperar, descanso, molestias |
| `ember` | `#C9480F` | blanco | `#8F2F06` | Sesión de hoy, antes de entrenar, rodilla |
| `amber` | `#FFC233` | `#3A2600` | `#B87900` | Guarida, premios, mañana |
| `berry` | `#C8326F` | blanco | `#8D1F4C` | Combate, cuello |

El reparto por contenido vive en `src/components/ui/tones.ts`; no elijas tonos en las
pantallas si ya hay una función para ese contenido.

### Floki (ADR 0051)

Lobo siberiano a partir de un perro real, en 3D y con estilo anime: color plano, contorno de
tinta y mechones; nunca textura de pelo. Es **macho y rebelde**: ojos marrones rasgados, párpado
caído, una ceja levantada y media sonrisa con colmillo. Ni dulce ni enfadado. Al celebrar saca la
lengua. Blanco crema, gorro gris con franja blanca de la frente al hocico, banda oscura del ojo a
la oreja, silla casi negra en el lomo, cola enroscada de base oscura y almohadillas oscuras en las
manos. Sin arnés ni collar.

- **La cola nunca tapa el ejercicio:** boca arriba se tiende al lado contrario de la cámara.
- **Accesorios:** bandana tubular de camuflaje oscuro, gafas de nieve de una lente, cinta ninja con
  un zarpazo propio, esterilla dorada y halo de humo que se cierra sobre la cabeza. En los
  ejercicios no lleva ninguno.
- **Expresiones:** `smirk-rebel`, `focused`, `zen-closed`, `effort`, `howl-happy`, `sleepy` y `wink`.
- **El dibujo plano** (`--floki-*` en `globals.css`) queda solo como respaldo de los ejercicios donde
  no hay 3D, con las cuatro primeras expresiones.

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

- **Color sólido, nunca degradado.** Sin sombras difuminadas, desenfoques ni animación
  infinita (salvo Floki). Se anima solo `transform` y `opacity`.
- **Relieve = se puede tocar** (o es una pieza protagonista): canto sólido de 3–5 px que
  se hunde al pulsar. `.pressable`, `.chip-key` y `.button` ya lo traen.
- **Una acción primaria por pantalla.** Sobre un bloque de color es papel blanco.
- **Papel**: lo que hay que leer encima de una escena (bocadillo, cifras) va en
  `bg-tone-paper text-tone-deep`.
- Pantallas de trabajo (ajustes, datos, formularios): paneles neutros, sin bloques.
- Estados de seguridad con **texto + icono**, nunca solo color (`SafetyBanner`), y
  siempre fuera de hojas o diálogos. Con molestias la sesión va en `glacier`.
- `border` es decorativo; el límite de un campo usa `field-border`.
- Vibra y suena según Ajustes: suenan las acciones principales y las recompensas, nunca
  la navegación (ADR 0048).

## Navegación inferior

Barra flotante opaca de 72 px, a todo el ancho (máximo 384 px), con borde y canto.

- Cuatro destinos con **etiqueta siempre visible** (icono relleno de 28 px + texto 12 px).
- El activo se rellena con el tono de su territorio.
- Área táctil mínima de 56 px por ítem.

## Piezas

| Pieza | Para qué |
| --- | --- |
| `ColorCard` + `Carousel` | Contenido a todo color en colecciones deslizables |
| `IconTile` | Icono en ficha de color, en filas y opciones |
| `TrailStep` / `WeekTrail` | Paradas del día y semana como camino |
| `TundraScene` + `FlokiIdle` | Escena de Floki en cabeceras |
| `EmptyState` | Nada que enseñar: Floki lo dice y ofrece la salida |
| `SectionHeading` | Título de sección con su dato o enlace |
| `RegionIcon` / `RoutineKindIcon` / `GoalIcon` | Zona, tipo y objetivo |
| `Confetti` | Solo al cerrar una práctica; nada con movimiento reducido |

## Patrones de pantalla

- **Cabecera**: `ScreenHeader` (h1 de 30 px, descripción opcional y una acción). La
  marca no se repite en cada pantalla.
- **Búsqueda**: `SearchField` de 52 px, icono a la izquierda y botón de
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
  `fieldBaseClassName` (radio 16 px, borde de 2 px, `field-border`, fondo `surface`, padding y foco);
  el `Select` añade una flecha triangular rellena con el mismo margen interior que el
  texto. Las tarjetas y bloques del onboarding usan superficies redondeadas sin borde.
- **Listas**: `ListRow variant="card"` (panel con `IconTile`, título, meta y la acción
  final fuera del enlace). `row` queda para accesos dentro de otra superficie.
- **Explorar**: rutinas en colecciones; «Ver las N» o buscar pasa a lista. Las zonas del
  cuerpo son un filtro a un toque encima de los ejercicios.
- **Reproductor**: nombre, dosis y cuenta atrás legibles a distancia; color solo en el
  descanso.
- **Etiquetas**: `Tag` (`neutral`, `accent`, `secondary`) para regiones, método y estado.
- **Senda**: estadísticas, Floki en su tundra con el saludo, cuatro fichas de check-in y
  el camino del día (sesión, Calma, misiones). Solo la sesión lleva la acción primaria.
  El detalle (motivos, ejercicios, alternativas) se abre en una hoja inferior.

## Tipografía y forma

- **Titulares, cifras y botones**: Nunito ExtraBold (`font-display`), empaquetada en
  `src/assets/fonts` con su licencia OFL.
- **Texto**: `system-ui`; base móvil **16 px**; pesos 400/500/600.
- «Lliure» sin mayúsculas forzadas.
- Radios: bloques **28 px**, paneles y tarjetas **24 px**, botones, fichas y campos
  **16 px**.
- Safe areas vía `--app-safe-*`; objetivos táctiles ≥44 px; `prefers-reduced-motion` y el
  ajuste `reducedMotion` se respetan.

## Contraste

`src/tests/theme-contrast.test.ts` verifica los pares de referencia en ambos temas:
texto, acento y estados ≥4.5:1 y límite de control ≥3:1; `theme-parity.test.ts` añade los
seis tonos. Si cambian los hex del CSS, deben actualizarse en el test.

## Assets

Marca: **flor y cumbre**, cinco pétalos blancos que se abren sobre una montaña ámbar con
nieve, en fondo menta `#0A8F6B`. Los pétalos son la calma y el gesto de abrirse; la montaña,
la senda. Sin degradados, para que aguante en pequeño y en un solo tono. Floki vive dentro
de la app, no en el icono.

- `public/lliure-icon.svg` — icono de app 1024×1024. Es el **favicon** (`index.html`).
- `public/lliure-icon-square.svg` — el mismo icono **a sangre**, fuente rasterizable.
- `public/lliure-symbol.svg` — símbolo **transparente**, usado a 28 px donde haga falta.
- `assets/icon-only.svg` — fuente del icono **legado** Android.
- `assets/icon-foreground.svg` / `assets/icon-background.svg` — capas del icono adaptativo.
- `assets/logo.svg` + `assets/logo-dark.svg` — símbolo para los splashes.

El arranque usa el símbolo sobre menta (claro) o menta oscura `#00533E` (oscuro).

### Android adaptativo y tonos del sistema

El icono adaptativo combina capas PNG con una capa monocroma vectorial:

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

Ejecuta siempre los dos, en ese orden: el primero **sobrescribe** los XML adaptativos sin la
capa `<monochrome>` y el segundo los restaura. También genera los iconos de `public/icons`.
