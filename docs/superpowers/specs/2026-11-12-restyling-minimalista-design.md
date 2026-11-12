# Diseño — Restyling minimalista de Lliure («paz visual»)

Fecha: 2026-11-12
Estado: pendiente de aprobación
Tamaño: proyecto (toca tokens globales, cinco pantallas y navegación)

## Intención

Lliure es funcionalmente completo (v1.1.0) pero visualmente ruidoso: fondo petróleo con
halo radial fijo, tarjetas y CTA con degradados, pastilla de navegación con degradado
menta→lavanda, y pantallas donde compiten seis bloques a la vez (Hoy) o dieciocho
controles (Ejercicios). Quien abre la app no sabe dónde mirar.

El objetivo es que la app se sienta **moderna y serena**, en la línea de Deepstash:

- superficies neutras, casi sin color;
- una sola acción primaria por pantalla;
- información agrupada y plegable, no apilada;
- tipografía como jerarquía principal, no cajas ni colores.

## Objetivos

1. **Tema claro por defecto** (sistema respetado), con el oscuro igual de cuidado.
2. **Quitar el ruido decorativo**: halo del `body`, degradados de tarjeta/CTA/nav,
   sombras coloreadas, marca repetida en cada cabecera.
3. **Nueva navegación inferior**: cápsula flotante, 5 pestañas, sin orbe.
4. **Ejercicios sin muro de filtros**: una línea de búsqueda + resumen + drawer.
5. **Hoy con un solo foco**: tarjeta de sesión + filas discretas.
6. Un **kit mínimo compartido** para que la consistencia no dependa de copiar clases.
7. Mantener AA, axe y objetivos táctiles ≥44 px. Sin dependencias nuevas.

## No objetivos

- No se toca dominio, aplicación, persistencia, contenido ni el motor de recomendación.
- No se añaden pantallas ni funciones nuevas.
- El reproductor y la respiración conservan su comportamiento; solo heredan tokens.
- Progreso y Perfil no se rediseñan en profundidad: cabecera, espaciado y filas.

## Anti-objetivos

- Devolver color a las superficies «para que se vea vivo».
- Ocultar avisos de seguridad, precauciones o texto legal para «limpiar».
- Reducir contraste o eliminar la etiqueta textual de los estados (nunca solo color).
- Cambiar la lógica de recomendación o el orden de los ítems de una rutina.

## Restricciones

- Tokens HeroUI v3 se sobrescriben en `src/styles/lliure-theme.css` sin `!important`,
  después de `@heroui/styles`.
- `src/tests/theme-contrast.test.ts` replica los hex del CSS: hay que actualizarlo junto
  al CSS o el test falla (es el guardia de AA).
- `src/tests/a11y.test.tsx` (axe) cubre las rutas principales, incluidas `/today`,
  `/exercises`, `/breathe`.
- Toda cadena visible pasa por `t()`; los locales `en`, `ca` y `es` están tipados entre sí.
- Sin `100vh`; safe areas vía `--app-safe-*`; `prefers-reduced-motion` y el ajuste
  `reducedMotion` se respetan.
- HeroUI v3 ya incluye `SearchField` y `Drawer` (`placement`): no hace falta nada nuevo.

## Enfoques considerados

- **A. Solo re-tintar (tokens + CSS).** Cambia todas las pantallas a la vez con poco
  riesgo, pero no arregla la densidad de Hoy ni de Ejercicios. Descartado: no produce la
  calma pedida.
- **B. Re-tintar + kit mínimo + cinco pestañas. (Elegido.)** Añade un kit pequeño
  (`ScreenHeader`, `SearchField`, `ListRow`, `Tag`, `FilterDrawer`), reescribe la
  navegación y las pantallas de las pestañas. Es lo que convierte «menos ruidoso» en
  «sereno».
- **C. Solo nav + Ejercicios.** Sirve para validar el rumbo, pero deja la mitad de la app
  con el lenguaje anterior. Descartado tras ver las maquetas.

## Decisiones

### 1. Paleta (light-first, neutra, un solo acento)

Claro (por defecto visual):

| Token | Valor | Notas |
| --- | --- | --- |
| `background` | `#F5F6F5` | gris neutro, no crema |
| `surface` | `#FFFFFF` | tarjetas y cápsula |
| `surface-secondary` | `#EEF0EF` | chips, segmentos |
| `surface-tertiary` | `#E3E7E6` | controles neutros |
| `foreground` | `#10191A` | 16.5:1 |
| `muted` | `#5E6B6D` | 5.1:1 |
| `accent` | `#0D5F51` | 7.0:1; CTA con texto blanco 7.6:1 |
| `accent-foreground` | `#FFFFFF` | |
| `brand-secondary` | `#5B4FB0` | 6.1:1, solo etiquetas de método |
| `border` | `#E3E7E6` | hairline decorativo |
| `field-border` | `#7E8B8A` | 3.26:1 (límite de control) |
| `success` / `warning` / `danger` | `#1B6B3A` / `#7A5200` / `#A3241D` | ≥6:1 |

Oscuro (misma estructura, más apagado que hoy):

| Token | Valor |
| --- | --- |
| `background` | `#0C1315` |
| `surface` | `#131D1F` |
| `surface-secondary` | `#1A2426` |
| `foreground` | `#EEF4F3` |
| `muted` | `#94A6A5` |
| `accent` | `#65DEC8` (se conserva la menta de marca) |
| `accent-foreground` | `#06211C` |
| `border` | `#223133` |
| `field-border` | `#56696C` |

Todos los pares del test superan 4.5:1 (texto) y el límite de control, 3:1.

Se **eliminan** `--gradient-accent`, `--gradient-surface`, `--gradient-glow`,
`.bg-gradient-*`, `.text-gradient-accent` y `.nav-pill`. Los degradados de la marca quedan
solo en el icono de app y en el orbe de respiración (que no es navegación).

### 2. Tema por defecto

`ThemeProvider` pasa de `useTheme('dark')` a `useTheme('system')`, y el onboarding deja de
escribir `theme: 'dark'`: `buildSettings()` (`src/features/onboarding/model.ts`) y
`DEFAULT_SETTINGS` (`src/features/profile/ProfilePage.tsx`) pasan a `'system'`. Las
instalaciones existentes conservan su valor guardado; el control de Ajustes sigue igual.

*Criterio:* «system» respeta el móvil en oscuro; en la mayoría de equipos (tema claro) se
verá el resultado aireado del rediseño.

### 2 bis. Chrome del sistema (en alcance)

`index.html` fija hoy `class="dark"` y `theme-color` petróleo, y `NativeShell` fija la barra
de estado en claro-sobre-oscuro. Con el tema por defecto siguiendo al sistema, el chrome
debe seguirlo o habrá un destello oscuro sobre una app clara:

- `index.html`: fondo de arranque neutro y script inline que aplica `data-theme` desde
  `prefers-color-scheme` antes del primer pintado (sin `localStorage`; el valor real lo
  confirma `ThemeProvider` al leer los ajustes).
- `NativeShell`: `StatusBar` y `theme-color` se actualizan al `resolvedTheme`.
- Los assets de splash/icono siguen en petróleo: **aplazado** y anotado como limitación
  conocida (el icono es marca, no tema).

### 3. Navegación inferior: cápsula flotante, 5 pestañas, sin orbe

- Cápsula a `14px` de los lados y del borde inferior (`max(14px, safe-area)`), altura
  **64 px**, radio completo, fondo `color-mix(surface 92%, transparent)` + `blur(14px)` y
  borde de 1 px.
- 5 ítems: Hoy · Rutinas · Ejercicios · Progreso · Perfil. Icono 22 px + etiqueta 10 px
  apilados; etiqueta **siempre visible** (no solo en el activo).
- Activo: círculo de **tinta** (`#0D1416` en claro, `#050A0B` en oscuro) de 56 px, icono y
  texto en blanco, peso 650. No usa menta: el acento queda para la acción primaria.
- `aria-current="page"` lo aporta `NavLink`; la etiqueta nunca se oculta a lectores.
- Se conserva el `layoutId` de framer-motion para el círculo activo, con `reduced-motion`
  respetado.
- Se retira el efecto de escala del icono (`scale: 1.1`): el círculo ya comunica el estado.
- `main` gana `padding-bottom` de 100 px para que la cápsula no tape contenido.

### 4. «Respirar»: dónde se entra

Hoy solo se llega desde la fila de atajos de Hoy (`/breathe`, uno de tres enlaces pequeños).
Al retirar esa fila, la entrada pasa a ser **una fila propia en Hoy**:

    [icono] Respirar            Ahora mismo · guiado  ›

Misma jerarquía visual que «Programa» y «Check-in», un toque desde el inicio, y se
mantiene el enlace directo `/breathe` (tests y deep links intactos). *Criterio:* la
respiración es la vía de recuperación más rápida de la app y no merece un orbe permanente
en el nav ni dos toques dentro de un menú.

El atajo «rutina de 5 min» no desaparece: se convierte en un chip dentro de la tarjeta de
sesión («Tengo 5 min») que fija `minutesOverride = 5`. El atajo a Progreso se elimina
porque ya está en el nav.

### 5. Ejercicios

Estructura final:

1. `h1` «Ejercicios» + contador en `muted`, y «Nuevo ejercicio» como acción de texto a la
   derecha (es el único acceso a `/exercises/new`; no se pierde).
2. `SearchField` redondo (icono a la izquierda, ✕ para limpiar), ancho completo.
3. Fila: a la izquierda resumen y a la derecha botón:
   - sin filtros: «118 ejercicios»;
   - con filtros: «2 filtros · Cadera, PNF» + «Limpiar»;
   - botón: pastilla `Filtros` con icono y contador mint cuando hay filtros activos.
4. Lista de filas (`ListRow` denso): nombre, resumen de una línea, chips de región/método y
   **estrella de favorito como acción final** (slot `trailing` de `ListRow`).
5. `library.disclaimer` se mantiene visible como una línea `muted` bajo la fila de filtros
   (no se oculta en el drawer: es texto de seguridad).
6. Estado vacío: mensaje + acción «Limpiar filtros».

Drawer (`Drawer placement="right"`, ancho `min(86vw, 360px)`, con backdrop):

- grupos en pastillas seleccionables: Región (+ mapa corporal), Deporte, Método, Equipo,
  Capacidad, Acción, Fase, Impacto;
- ajustes rápidos: Favoritos · Mi equipo · Mis ejercicios;
- pie fijo: «Limpiar» (ghost) + «Ver N» (primario, cierra el drawer).

El filtrado es **en vivo**: el pie muestra el resultado real y no hay paso de «aplicar».
La lógica de filtrado se extrae a `src/features/exercises/filters.ts` como funciones puras
(`matchesFilters`, `activeFilterCount`, `summarizeFilters`) para poder testearlas sin DOM.

### 6. Hoy

Orden en pantalla:

1. Cabecera sin `BrandMark`: fecha + saludo (`h1`). Sin avatar decorativo.
2. Chip del deporte del día (y, si existe, `nextActivity.startsInMinutes` en lenguaje
   relativo: «empiezas en unas 4 h»). No se inventa una hora de entreno: el perfil no la
   guarda.
3. **Banner de seguridad** (`SafetyBanner`) si el estado es `modify`/`stop`. Siempre
   visible, **nunca** dentro de una hoja.
4. **Tarjeta única de sesión**: título, duración · ejercicios · material, chips, CTA
   «Empezar» y, debajo, como texto: «¿Por qué esta sesión?» y «Otra opción».
   - «¿Por qué esta sesión?» abre una **hoja inferior** con motivos, lista de ejercicios
     (cada uno con sus instrucciones), métodos excluidos y el diff «qué ha cambiado».
   - «Otra opción» abre la misma hoja con las alternativas; su «Empezar» vive dentro, así
     que en pantalla sigue habiendo una sola acción primaria.
5. **Botón de check-in**: si no hay check-in de hoy, botón suave a ancho completo
   «¿Cómo te encuentras hoy?» que abre la hoja con el formulario. Si ya hay check-in, el
   mismo botón pasa a estado resuelto («Energía alta · sin molestias» + «Editar») y abre
   la hoja con el resumen.
6. Línea de semana: etiqueta + barra fina + `3/4` (sustituye al anillo).
7. Filas: `Programa` (solo estado: semana/foco + enlace a `/programs`, sin botón de
   inicio), `Respirar`, `Tus rutinas` (hasta 4 filas que llevan al detalle de la rutina y
   un enlace «Ver todas»; se retira el inicio a un toque desde aquí).
8. Se mantiene la tarjeta de sesión activa (reanudar/descartar) arriba, re-estilada.

Cuando hay un programa activo, la tarjeta única es la **rutina del programa**. La
recomendación del día baja a una fila secundaria «Otra opción para hoy» que abre la misma
hoja; no desaparece, pero no compite.

Se retiran los tres atajos en rejilla: «5 min» pasa a chip dentro de la tarjeta («Tengo
5 min», fija `minutesOverride = 5`), «Progreso» ya está en el nav y «Respirar» gana su
fila. Se retira también el lema final centrado.

### 7. Kit compartido

| Pieza | Ruta | Para qué |
| --- | --- | --- |
| `ScreenHeader` | `src/components/ui/ScreenHeader.tsx` | `h1` + subtítulo + acción opcional |
| `SearchField` | `src/components/ui/SearchField.tsx` | envoltorio redondo sobre HeroUI `SearchField` |
| `ListRow` | `src/components/ui/ListRow.tsx` | fila icono + título + meta + chevron (Link o botón) con slot `trailing` |
| `Tag` | `src/components/ui/Tag.tsx` | chips `neutral`/`accent`/`secondary` |
| `FilterDrawer` | `src/features/exercises/FilterDrawer.tsx` | panel de filtros de la biblioteca |

`SectionTitle` y `PageHeader` siguen; `PageHeader` pasa a usar `ScreenHeader` por dentro.

### 8. Pantallas y alcance

Reescritas visualmente: `AppShell`, `BottomNav`, Hoy, Ejercicios, Rutinas, Progreso,
Perfil. El resto (detalle de ejercicio, constructor, reproductor, respiración, datos,
ajustes, onboarding) hereda tokens y no se toca salvo lo que rompa por retirar utilidades.

**Rutinas** (alcance cerrado): misma anatomía que Ejercicios pero más simple —
`ScreenHeader` con «Programas» y «Nueva rutina» como acciones de texto,
`SearchField`, y **segmento** «Todas / Mías / Plantillas» en lugar de drawer (solo hay un
criterio de tipo, no merece panel). Las secciones Mías/Plantillas pasan a filas con
estrella como acción final. Sin módulo de filtros propio ni tests nuevos.

**Progreso y Perfil**: solo cabecera, espaciado, filas y tokens. Los gráficos y sus
etiquetas se conservan tal cual.

## Riesgos

- **Contraste**: cualquier hex nuevo obliga a actualizar `theme-contrast.test.ts`.
- **Cápsula sobre contenido**: inputs al final de una lista pueden quedar bajo nav; se
  resuelve con el padding inferior de `main` y revisando las pantallas largas.
- **Teclado abierto**: en Android la cápsula puede montarse sobre el teclado; se acepta
  (misma situación que la barra actual, que también es sticky).
- **Etiquetas a 320 px**: «Ejercicios» es la más larga; se valida a 320/360/430 px y se
  reduce a 9.5 px por debajo de 360 px si hace falta.
- **Pérdida de identidad**: mitigado conservando la menta como acento y el petróleo en
  el tema oscuro.

## Verificación

- `bun run lint && bun run typecheck && bun run test && bun run build` en verde.
- `theme-contrast.test.ts` con los hex nuevos.
- `a11y.test.tsx` sin violaciones en `/today` y `/exercises` (incluye el drawer abierto).
- Tests nuevos de `filters.ts` (conteo, resumen, combinaciones).
- Revisión manual a 320/360/430 px en claro y oscuro, con y sin teclado.

## Documentación

- `docs/BRAND.md`: tabla de tokens, reglas de forma (cápsula, radios, tipografía),
  patrones de búsqueda/filtros y de filas.
- Nuevo ADR `docs/adr/0039-restyling-minimalista.md`: sistema visual v2, sustituye la
  parte visual de ADR 0025 y deja constancia de la retirada de degradados y del cambio de
  tema por defecto.

## Lo que queda al constructor

Escala fina de espaciado, iconos definitivos (trazo 1.8, 22-24 px), animaciones de entrada
del drawer y microinteracciones de la cápsula, siempre respetando movimiento reducido.
