# Restyling minimalista — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sustituir el lenguaje visual «petróleo + degradados» por uno claro, neutro y sereno (una acción primaria, sin decoración), con navegación inferior en cápsula flotante y la biblioteca de ejercicios con buscador + drawer de filtros.

**Architecture:** El cambio se apoya en los tokens semánticos de HeroUI v3 (`src/styles/lliure-theme.css`), sobre los que ya están construidos todos los componentes. Encima se añade un kit mínimo (`ScreenHeader`, `SearchField`, `Tag`, `ListRow`) y se reescriben las cinco pestañas. La lógica de filtrado de ejercicios sale de la UI a un módulo puro para poder testearse sin DOM.

**Tech Stack:** React 19 · TypeScript estricto · Vite 8 · Tailwind v4 · HeroUI v3 (`Drawer`, `Modal`, `SearchField`) · framer-motion · i18next · Vitest + Testing Library (happy-dom) · Bun.

**Spec:** `docs/superpowers/specs/2026-11-12-restyling-minimalista-design.md`

## Global Constraints

- Tokens HeroUI se sobrescriben en `src/styles/lliure-theme.css` **sin `!important`**, después de `@heroui/styles`.
- Paleta exacta del spec: claro `background #F5F6F5`, `surface #FFFFFF`, `foreground #10191A`, `muted #5E6B6D`, `accent #0D5F51`, `accent-foreground #FFFFFF`, `brand-secondary #5B4FB0`, `border #E3E7E6`, `field-border #7E8B8A`, `success #1B6B3A`, `warning #7A5200`, `danger #A3241D`; oscuro `background #0C1315`, `surface #131D1F`, `foreground #EEF4F3`, `muted #94A6A5`, `accent #65DEC8`, `accent-foreground #06211C`, `border #223133`, `field-border #56696C`.
- Toda cadena visible pasa por `t()`; añade la clave en `es`, `ca` y `en` (`src/app/i18n/locales/`). Los tres se tipan entre sí: una clave que falte rompe `tsc`.
- Objetivos táctiles ≥44 px; safe areas con `--app-safe-top` / `--app-safe-bottom`; sin `100vh`; respetar `prefers-reduced-motion` y `AppSettings.reducedMotion`.
- No se toca `src/domain`, `src/application`, `src/infrastructure` ni `src/content`.
- No se añaden dependencias.
- Nada de degradados ni sombras de color en superficies, CTA ni navegación.
- Comandos: `bun run lint`, `bun run typecheck`, `bun run test`, `bun run build`. Cierra cada tarea en verde.

## Review Focus

- **El último elemento de una lista larga no queda tapado por la cápsula** (Ejercicios, Rutinas, Perfil a 320 px y con safe area).
- **Con el drawer abierto, cerrar sin tocar nada conserva los filtros previos**, y «Limpiar» deja de mostrar filtros pero no borra el texto del buscador.
- **Cancelar la hoja de check-in no guarda nada** y el botón vuelve a su estado anterior.
- **Ningún elemento queda invisible al retirar los degradados**: barras de progreso de reproductor, onboarding y gráficas deben seguir pintando con color sólido.
- **Cambiar el tema del sistema en caliente** repinta superficies de la cápsula y la barra de estado, sin recargar.

---

### Task 1: Tokens neutros y retirada de la decoración

**Files:**
- Modify: `src/styles/lliure-theme.css`
- Modify: `src/styles/globals.css`
- Modify: `src/tests/theme-contrast.test.ts`
- Modify: `src/features/player/PlayerPage.tsx` (`bg-gradient-accent` → `bg-accent`)
- Modify: `src/features/onboarding/OnboardingPage.tsx` (`bg-gradient-accent` → `bg-accent`)
- Modify: `src/components/charts/DailyBars.tsx` (`bg-gradient-accent` → `bg-accent`)
- Modify: `src/features/progress/ProgressPage.tsx`, `src/features/programs/ProgramsPage.tsx`, `src/features/exercises/*`, `src/features/profile/ProfilePage.tsx`, `src/features/today/TodayPage.tsx`, `src/features/today/RecommendationView.tsx`: quitar la clase `bg-gradient-surface` (solo esa clase) de los `Card` que la usan.

**Interfaces:**
- Produces: tokens semánticos nuevos (`--background`, `--surface`, `--surface-secondary`, `--foreground`, `--muted`, `--accent`, `--accent-foreground`, `--brand-secondary`, `--border`, `--field-border`, …) y la ausencia de `--gradient-*`, `.bg-gradient-*`, `.text-gradient-accent` y `.nav-pill`.

- [ ] **Step 1: Actualiza la paleta del test de contraste** en `src/tests/theme-contrast.test.ts` con los valores del spec (`DARK` y `LIGHT`).

- [ ] **Step 2: Ejecuta el test para verlo fallar**

Run: `bunx vitest run src/tests/theme-contrast.test.ts`
Expected: FAIL — los hex de `theme-contrast.test.ts` ya no coinciden con el comportamiento esperado de la paleta antigua en el caso del límite de control y las ratios fuera de rango.

- [ ] **Step 3: Reescribe los dos bloques de tema** de `src/styles/lliure-theme.css` con la paleta del spec. Mantén `--success-foreground`, `--warning-foreground`, `--danger-foreground`, `--default`, `--field-*`, `--separator`, `--focus`, `--link` y `--accent-hover` apuntando a los tokens nuevos. Conserva los tres tonos de respiración (`--breath-inhale/hold/exhale`). **Elimina** `--gradient-accent`, `--gradient-surface` y `--gradient-glow`.

- [ ] **Step 4: Limpia `globals.css`**: quita `background-image: var(--gradient-glow)` del `body`; elimina `.bg-gradient-accent`, `.bg-gradient-surface`, `.text-gradient-accent` y `.nav-pill`; deja `.card { border-radius: 1.125rem; }`.

- [ ] **Step 5: Sustituye los usos de degradado** por color sólido (`bg-accent`) en reproductor, onboarding y `DailyBars`, y quita `bg-gradient-surface` de las tarjetas.

- [ ] **Step 6: Verifica que no queda rastro**

Run: `grep -rn "gradient" src/ --include=*.tsx --include=*.ts --include=*.css`
Expected: sin resultados (salvo `--breath-*`, que no usa la palabra).

- [ ] **Step 7: Tests y tipos**

Run: `bunx vitest run src/tests/theme-contrast.test.ts && bun run typecheck && bun run lint`
Expected: PASS

- [ ] **Step 8: Commit**

```bash
git add -A src/styles src/tests/theme-contrast.test.ts src/features src/components
git commit -m "style: paleta neutra y retirada de degradados"
```

---

### Task 2: Tema por defecto «system» y chrome del sistema

**Files:**
- Modify: `src/app/providers/ThemeProvider.tsx` (`useTheme('dark')` → `useTheme('system')`)
- Modify: `src/features/onboarding/model.ts` (`buildSettings`)
- Modify: `src/features/profile/ProfilePage.tsx` (`DEFAULT_SETTINGS.theme`)
- Modify: `index.html`
- Modify: `src/app/providers/NativeShell.tsx`
- Test: `src/tests/onboarding-model.test.ts`

**Interfaces:**
- Consumes: tokens de Task 1.
- Produces: `AppSettings.theme` por defecto `'system'`.

- [ ] **Step 1: Escribe el test** en `src/tests/onboarding-model.test.ts`:

```ts
it('defaults the theme to the system setting', () => {
  const settings = buildSettings(/* argumentos que ya usa el resto del archivo */)
  expect(settings.theme).toBe('system')
})
```

- [ ] **Step 2: Ejecuta y comprueba que falla**

Run: `bunx vitest run src/tests/onboarding-model.test.ts`
Expected: FAIL — `expected 'dark' to be 'system'`.

- [ ] **Step 2 bis: Escribe el test del chrome nativo** en `src/tests/native-theme.test.tsx`: con `vi.mock('@capacitor/status-bar')` y `Capacitor.isNativePlatform` a `true`, renderizar `NativeShell` dentro de un `ThemeContext` con `resolvedTheme: 'light'` debe llamar a `StatusBar.setStyle({ style: Style.Light })`; con `'dark'`, a `Style.Dark`. Hoy falla porque el estilo es fijo.

- [ ] **Step 3: Cambia los tres valores por defecto** (`ThemeProvider`, `buildSettings`, `DEFAULT_SETTINGS`) a `'system'`.

- [ ] **Step 4: Chrome web**. En `index.html`: quita `class="dark" data-theme="dark"` del `<html>`, deja `<meta name="theme-color" content="#F5F6F5" media="(prefers-color-scheme: light)">` y otro con `#0C1315` y `media="(prefers-color-scheme: dark)"`, y añade antes de `</head>`:

```html
<script>
  document.documentElement.dataset.theme = window.matchMedia(
    '(prefers-color-scheme: dark)',
  ).matches
    ? 'dark'
    : 'light'
</script>
```

Sin `localStorage`: el valor real lo confirma `ThemeProvider` al cargar los ajustes.

- [ ] **Step 5: Chrome nativo**. En `NativeShell`, sustituye el `setStyle`/`setBackgroundColor` fijos por un efecto que dependa de `useAppTheme().resolvedTheme`:

```ts
const isDark = resolvedTheme === 'dark'
void StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light })
void StatusBar.setBackgroundColor({ color: isDark ? '#0C1315' : '#F5F6F5' })
```

Colócalo en un `useEffect` con `[resolvedTheme]` dentro de la comprobación `Capacitor.isNativePlatform()`; el listener del botón atrás se queda en su efecto actual.

- [ ] **Step 6: Verifica**

Run: `bunx vitest run src/tests/onboarding-model.test.ts src/tests/theme-contrast.test.ts && bun run typecheck`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git commit -am "feat: tema por defecto siguiendo al sistema"
```

---

### Task 3: Kit de UI silenciosa

**Files:**
- Create: `src/components/ui/ScreenHeader.tsx`
- Create: `src/components/ui/Tag.tsx`
- Create: `src/components/ui/SearchField.tsx`
- Create: `src/components/ui/ListRow.tsx`
- Modify: `src/components/ui/PageHeader.tsx` (usar `ScreenHeader` por dentro, conservando `backTo`)
- Test: `src/tests/ui-kit.test.tsx`

**Interfaces:**
- Produces:

```ts
// ScreenHeader
type ScreenHeaderProps = {
  title: string
  description?: string
  action?: ReactNode
  backTo?: string
}
export function ScreenHeader(props: ScreenHeaderProps): JSX.Element // renderiza <h1>

// Tag
type TagTone = 'neutral' | 'accent' | 'secondary'
export function Tag({ tone = 'neutral', children }: { tone?: TagTone; children: ReactNode }): JSX.Element

// SearchField
type SearchFieldProps = {
  value: string
  onChange: (value: string) => void
  placeholder: string
  label: string
}
export function SearchField(props: SearchFieldProps): JSX.Element // input type="search", icono decorativo, botón «limpiar» con aria-label propio

// ListRow
type ListRowProps = {
  to?: string          // renderiza <Link> con chevron
  onPress?: () => void // renderiza <button>
  icon?: ReactNode
  title: ReactNode
  meta?: ReactNode
  trailing?: ReactNode
  trailingLabel?: string // aria-label del botón trailing
}
export function ListRow(props: ListRowProps): JSX.Element // altura mínima 56 px
```

- [ ] **Step 1: Escribe los tests** en `src/tests/ui-kit.test.tsx`: `ScreenHeader` expone un `h1` con el título; `SearchField` limpia al pulsar su botón y llama a `onChange('')`; `ListRow` con `to` es un enlace y con `trailing` **no** anida el botón dentro del enlace (el `trailing` va como hermano); `Tag` pinta el texto.

- [ ] **Step 2: Ejecuta y comprueba que fallan**

Run: `bunx vitest run src/tests/ui-kit.test.tsx`
Expected: FAIL — módulos no encontrados.

- [ ] **Step 3: Implementa los cuatro componentes** con las firmas de arriba y utilidades semánticas (`bg-surface`, `text-muted`, `border-border`, `rounded-full`). Sin gradientes ni sombras de color.

- [ ] **Step 4: Ejecuta y comprueba que pasan**

Run: `bunx vitest run src/tests/ui-kit.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/ui src/tests/ui-kit.test.tsx
git commit -m "feat: kit de UI silenciosa"
```

---

### Task 4: Cápsula flotante y shell

**Files:**
- Rewrite: `src/app/layout/BottomNav.tsx`
- Modify: `src/app/layout/AppShell.tsx`
- Test: `src/tests/nav.test.tsx`

**Interfaces:**
- Consumes: tokens de Task 1.
- Produces: `BottomNav` sin API pública (sigue sin props).

- [ ] **Step 1: Escribe el test** `src/tests/nav.test.tsx` con `createMemoryRouter(routes, { initialEntries: ['/today'] })` y `AppProviders`: renderiza 5 enlaces de navegación; el activo tiene `aria-current="page"`; todas las etiquetas (`Hoy`, `Rutinas`, `Ejercicios`, `Progreso`, `Perfil`) están visibles; **no** existe un sexto elemento de navegación (sin orbe).

- [ ] **Step 2: Ejecútalo y comprueba que falla**

Run: `bunx vitest run src/tests/nav.test.tsx`
Expected: FAIL — hoy hay barra con gradiente y `aria-current` sí existe; falla la comprobación de 5 ítems/etiquetas por la estructura esperada o el conteo.

- [ ] **Step 3: Reescribe `BottomNav`**: contenedor `nav` fijo abajo (no `sticky`) con `left-0 right-0 px-3.5` y `bottom: max(14px, var(--app-safe-bottom))`, `pointer-events-none` en el envoltorio y `pointer-events-auto` en la cápsula. Cápsula: `h-16 rounded-full`, `bg-surface/90`, `backdrop-blur`, `border border-border`. Cada ítem: icono 22 px + etiqueta `text-[10px]` **siempre visible**, `min-h-14`. Activo: círculo de 56 px con `bg-[#0D1416] dark:bg-[#050A0B]`, texto e icono blancos, `font-semibold`, `layoutId="nav-active"`. Retira el `animate={{ scale }}` del icono. `prefers-reduced-motion`: sin `layoutId` animado.

- [ ] **Step 4: Ajusta `AppShell`**: `main` con `pb-[calc(var(--app-safe-bottom)+100px)]` para que la cápsula no tape contenido.

- [ ] **Step 5: Verifica**

Run: `bunx vitest run src/tests/nav.test.tsx && bun run typecheck && bun run lint`
Expected: PASS

- [ ] **Step 6: Comprobación manual de Review Focus**

Abre `/exercises`, desplázate al final y confirma a 320 y 430 px que la última fila queda por encima de la cápsula.

- [ ] **Step 7: Commit**

```bash
git commit -am "feat: navegación inferior en cápsula flotante"
```

---

### Task 5: Filtros de ejercicios como módulo puro

**Files:**
- Create: `src/features/exercises/filters.ts`
- Test: `src/tests/exercise-filters.test.ts`

**Interfaces:**
- Produces:

```ts
import type { BodyRegion, Equipment, Method, Sport } from '@/domain/shared/taxonomy'
import type { MovementAction, MovementCapacity, SessionPhase } from '@/domain/sports'

export type Impact = 'none' | 'low' | 'moderate' | 'high'
export type AnyFilter<T extends string> = 'all' | T

export type ExerciseFilters = {
  query: string
  region: AnyFilter<BodyRegion>
  method: AnyFilter<Method>
  equipment: AnyFilter<Equipment>
  sport: AnyFilter<Sport>
  capacity: AnyFilter<MovementCapacity>
  action: AnyFilter<MovementAction>
  phase: AnyFilter<SessionPhase>
  impact: AnyFilter<Impact>
  favoritesOnly: boolean
  customOnly: boolean
  onlyMyEquipment: boolean
}

export type FilterContext = {
  isFavorite: (id: string) => boolean
  customIds: ReadonlySet<string>
  profileEquipment: readonly Equipment[]
  locale: SupportedLocale
}

export const EMPTY_FILTERS: ExerciseFilters

export function activeFilterCount(filters: ExerciseFilters): number
export function matchesFilters(exercise: Exercise, filters: ExerciseFilters, ctx: FilterContext): boolean
export function filterSummary(filters: ExerciseFilters, ctx: Pick<FilterContext, 'locale'>): string[] // etiquetas legibles, sin la palabra «filtros»
```

- [ ] **Step 1: Escribe los tests** en `src/tests/exercise-filters.test.ts` con ejercicios reales de `@/content`: sin filtros cuenta 0; región + método cuenta 2 y `filterSummary` devuelve `['Cadera', 'PNF']` en `es`; `favoritesOnly` cuenta 1; la búsqueda ignora mayúsculas y acentos de los alias; combinación imposible devuelve 0 resultados.

- [ ] **Step 2: Ejecuta y comprueba que falla**

Run: `bunx vitest run src/tests/exercise-filters.test.ts`
Expected: FAIL — módulo no encontrado.

- [ ] **Step 3: Implementa `filters.ts`** replicando exactamente la lógica actual de `ExercisesPage.tsx` (líneas 201-265) y reutilizando `localize`.

- [ ] **Step 4: Verifica**

Run: `bunx vitest run src/tests/exercise-filters.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/features/exercises/filters.ts src/tests/exercise-filters.test.ts
git commit -m "feat: filtros de ejercicios como módulo puro"
```

---

### Task 6: Ejercicios con buscador y drawer

**Files:**
- Create: `src/features/exercises/FilterDrawer.tsx`
- Rewrite: `src/features/exercises/ExercisesPage.tsx`
- Modify: `src/app/i18n/locales/{es,ca,en}.ts`
- Test: `src/tests/exercises-filters-ui.test.tsx`

**Interfaces:**
- Consumes: `ExerciseFilters`, `EMPTY_FILTERS`, `activeFilterCount`, `matchesFilters`, `filterSummary` (Task 5); `SearchField`, `ScreenHeader`, `Tag`, `ListRow` (Task 3).
- Produces:

```ts
type FilterDrawerProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  filters: ExerciseFilters
  onChange: (next: ExerciseFilters) => void
  onClear: () => void
  resultCount: number
  regionOptions: BodyRegion[]
  methodOptions: Method[]
  sportOptions: Sport[]
  capacityOptions: MovementCapacity[]
  actionOptions: MovementAction[]
  phaseOptions: SessionPhase[]
}
```

Claves i18n nuevas (es / ca / en): `exercises.filters.open` («Filtros»), `exercises.filters.activeCount` («{{count}} filtros»), `exercises.filters.apply` («Ver {{count}}»), `exercises.filters.quick` («Ajustes rápidos»), `exercises.filters.title`.

- [ ] **Step 1: Escribe el test de UI** `src/tests/exercises-filters-ui.test.tsx`: abre `/exercises`; escribe en el buscador y comprueba que la lista se reduce; pulsa «Filtros», elige una región en el drawer y comprueba que el contador del botón y el resumen muestran «1 filtro»; pulsa «Ver N» y el drawer se cierra conservando el filtro; pulsa «Limpiar» y vuelve el total.

- [ ] **Step 2: Ejecútalo y comprueba que falla**

Run: `bunx vitest run src/tests/exercises-filters-ui.test.tsx`
Expected: FAIL — no existe el botón «Filtros».

- [ ] **Step 3: Implementa `FilterDrawer`** con `Drawer` de HeroUI (`useOverlayState`, `placement="right"`, `className="w-[min(86vw,360px)]"`), grupos en pastillas (`ToggleButton` o `<button aria-pressed>`), pie fijo con «Limpiar» + «Ver N».

- [ ] **Step 4: Reescribe `ExercisesPage`** con la anatomía del spec (título + «Nuevo ejercicio», `SearchField`, fila resumen/`Filtros`, disclaimer visible, filas con estrella en `trailing`). El estado pasa a un único `ExerciseFilters`.

- [ ] **Step 5: Verifica**

Run: `bunx vitest run src/tests/exercises-filters-ui.test.tsx src/tests/a11y.test.tsx && bun run typecheck && bun run lint`
Expected: PASS (axe sin violaciones con el drawer cerrado).

- [ ] **Step 6: Review Focus** — cierra el drawer sin tocar nada y confirma que los filtros siguen; comprueba que «Limpiar» no borra el texto del buscador.

- [ ] **Step 7: Commit**

```bash
git commit -am "feat: ejercicios con buscador y drawer de filtros"
```

---

### Task 7: Hoy — tarjeta única y hoja de detalle

**Files:**
- Create: `src/features/today/RecommendationSheet.tsx`
- Modify: `src/features/today/RecommendationView.tsx` (deja de renderizar motivos/alternativas inline; los expone a la hoja)
- Modify: `src/features/today/TodayPage.tsx`
- Modify: `src/app/i18n/locales/{es,ca,en}.ts`
- Test: `src/tests/today-recommendation.test.tsx`

**Interfaces:**
- Consumes: `Tag`, `ListRow`, `ScreenHeader`.
- Produces:

```ts
type RecommendationSheetProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  mode: 'why' | 'alternatives'
  recommendation: Recommendation
  onStart?: (routine: GeneratedRoutine) => void
  changes?: RecommendationChange
}
```

Claves nuevas: `today.session.why` («¿Por qué esta sesión?»), `today.session.other` («Otra opción»), `today.session.short` («Tengo 5 min»), `today.session.program` («Otra opción para hoy»).

- [ ] **Step 1: Escribe el test** `src/tests/today-recommendation.test.tsx`: en `/today` hay un solo botón primario («Empezar»); pulsar «¿Por qué esta sesión?» abre una hoja con los motivos; «Otra opción» abre la hoja con las alternativas; el `SafetyBanner` (cuando `status !== 'ready'`) sigue **fuera** de la hoja.

- [ ] **Step 2: Ejecuta y comprueba que falla**

Run: `bunx vitest run src/tests/today-recommendation.test.tsx`
Expected: FAIL — hoy hay varios botones primarios y no existe la hoja.

- [ ] **Step 3: Crea `RecommendationSheet`** con `Modal placement="bottom"` + `scroll="inside"`, título según `mode`, y dentro: motivos + métodos excluidos + diff (`why`) o alternativas con su «Empezar» (`alternatives`).

- [ ] **Step 4: Reduce `RecommendationView`** a la tarjeta: título, meta, chips de contexto, CTA, y dos acciones de texto que abren la hoja. Mueve el `SafetyBanner` a `TodayPage` para que quede siempre visible.

- [ ] **Step 5: Reestructura `TodayPage`** en el orden del spec (cabecera, chip de deporte, banner, tarjeta, filas, línea de semana). Retira la rejilla de atajos y el lema final; «Tengo 5 min» fija `minutesOverride = 5`. Mantén de momento el `CheckInForm`/`CheckInSummary` actuales donde están: Task 8 los sustituye por el botón.

- [ ] **Step 6: Verifica**

Run: `bunx vitest run src/tests/today-recommendation.test.tsx src/tests/a11y.test.tsx && bun run typecheck && bun run lint`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git commit -am "feat: Hoy con tarjeta única y hoja de detalle"
```

---

### Task 8: Hoy — check-in como botón y filas discretas

**Files:**
- Create: `src/features/today/CheckInButton.tsx`
- Modify: `src/features/today/TodayPage.tsx`
- Modify: `src/features/today/CheckInSummary.tsx` (pasa a usarse dentro de la hoja)
- Modify: `src/features/today/YourRoutines.tsx` (filas con `ListRow`, sin botón de inicio)
- Modify: `src/app/i18n/locales/{es,ca,en}.ts`
- Test: `src/tests/today-checkin-button.test.tsx`

**Interfaces:**
- Consumes: `ListRow`, `CheckInForm`, `CheckInSummary`.
- Produces:

```ts
type CheckInButtonProps = {
  checkIn?: DailyCheckIn
  history?: DailyCheckIn[]
  availableMinutesDefault: number
  onSubmit: (checkIn: DailyCheckIn) => void
}
```

Claves nuevas: `today.checkIn.quick` («¿Cómo te encuentras hoy?»), `today.checkIn.done` («Check-in hecho · editar»), `today.checkIn.sheet` («Cómo te encuentras»).

- [ ] **Step 1: Escribe el test**: sin check-in, existe un botón «¿Cómo te encuentras hoy?»; al pulsarlo se abre la hoja con el formulario; cancelar no guarda (el botón sigue en su estado inicial); guardar cambia el botón a «Check-in hecho · editar» y cierra la hoja.

- [ ] **Step 2: Ejecuta y comprueba que falla**

Run: `bunx vitest run src/tests/today-checkin-button.test.tsx`
Expected: FAIL — el formulario está incrustado y no hay botón.

- [ ] **Step 3: Implementa `CheckInButton`**: botón de ancho completo (`variant="secondary"`, radio 16 px) que abre `Modal placement="bottom"`; dentro, `CheckInForm` (sin check-in) o `CheckInSummary` + «Editar» (con check-in). El formulario en la hoja no usa `compact`.

- [ ] **Step 4: Convierte el programa y las rutinas en filas** con `ListRow`: `Programa` muestra semana/foco y enlaza a `/programs` (sin botón de inicio; cuando hay programa activo la tarjeta única ya es su rutina); `Tus rutinas` enlaza al detalle y añade «Ver todas».

- [ ] **Step 5: Verifica**

Run: `bunx vitest run src/tests/today-checkin-button.test.tsx src/tests/today-recommendation.test.tsx src/tests/a11y.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git commit -am "feat: check-in como botón y filas discretas en Hoy"
```

---

### Task 9: Rutinas con la nueva anatomía

**Files:**
- Rewrite: `src/features/routines/RoutinesPage.tsx`
- Modify: `src/app/i18n/locales/{es,ca,en}.ts` (solo si falta `routines.allKinds`)
- Test: `src/tests/routines-page.test.tsx`

**Interfaces:**
- Consumes: `ScreenHeader`, `SearchField`, `ListRow`, `Tag`.

- [ ] **Step 1: Escribe el test**: la cabecera tiene un `h1` «Rutinas»; «Programas» y «Nueva rutina» siguen siendo enlaces; el buscador filtra plantillas y rutinas propias; el segmento «Todas / Mías / Plantillas» cambia la lista; la estrella alterna el favorito sin navegar.

- [ ] **Step 2: Ejecuta y comprueba que falla**

Run: `bunx vitest run src/tests/routines-page.test.tsx`
Expected: FAIL — no existe el segmento ni las filas.

- [ ] **Step 3: Reescribe la página** siguiendo el spec (sin drawer): cabecera con dos acciones de texto, `SearchField`, segmento de tipo, secciones Mías/Plantillas como filas con estrella en `trailing`.

- [ ] **Step 4: Verifica**

Run: `bunx vitest run src/tests/routines-page.test.tsx && bun run typecheck`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git commit -am "feat: Rutinas con buscador y segmento"
```

---

### Task 10: Progreso y Perfil

**Files:**
- Modify: `src/features/progress/ProgressPage.tsx`
- Modify: `src/features/profile/ProfilePage.tsx`
- Modify: `src/app/i18n/locales/{es,ca,en}.ts` (solo claves nuevas si hicieran falta)

**Interfaces:**
- Consumes: `ScreenHeader`, `ListRow`, `Tag`.

- [ ] **Step 1: Sustituye la cabecera** de ambas pantallas por `ScreenHeader` (título + descripción), quitando el `Card` de cabecera donde lo hubiera.

- [ ] **Step 2: Convierte las listas de ajustes de Perfil** en filas `ListRow` dentro de secciones con `SectionTitle`, manteniendo intactos los controles (`Select`, `NumberInput`, `LanguageSwitcher`).

- [ ] **Step 3: Ajusta espaciado** de Progreso (`gap-5` → `gap-6` entre secciones) sin tocar gráficos ni sus etiquetas.

- [ ] **Step 4: Verifica**

Run: `bunx vitest run src/tests/a11y.test.tsx && bun run typecheck && bun run lint`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git commit -am "style: Progreso y Perfil con el nuevo lenguaje"
```

---

### Task 11: Documentación y cierre

**Files:**
- Rewrite: `docs/BRAND.md` (tokens, forma, nav, patrones de búsqueda/filtros y filas)
- Create: `docs/adr/0039-restyling-minimalista.md`
- Modify: `AGENTS.md` (una línea en la sección de UI/tema apuntando a ADR 0039)

- [ ] **Step 1: Actualiza `BRAND.md`** con la tabla de tokens nueva, la geometría de la cápsula (64 px, 14 px de margen, círculo de tinta) y los patrones (buscador redondo, resumen + drawer, filas).

- [ ] **Step 2: Escribe el ADR 0039** con contexto, decisión (tema `system`, paleta neutra, sin degradados, cápsula, drawer) y consecuencias (ADR 0025 se mantiene en lo funcional; el lenguaje visual v2 lo sustituye).

- [ ] **Step 3: Revisa la coherencia** con `grep -rn "degradado\|gradient" docs/` y corrige lo que ya no sea cierto.

- [ ] **Step 4: Verificación completa**

Run: `bun run baseline`
Expected: typecheck, lint, formato, contenido, cobertura y build en verde.

- [ ] **Step 5: Commit**

```bash
git add docs AGENTS.md
git commit -m "docs: identidad v2 y ADR 0039"
```

---

## Autochequeo del plan

- Spec → tareas: tokens (1), tema y chrome (2), kit (3), nav (4), filtros puros (5), ejercicios (6), Hoy tarjeta+hoja (7), Hoy check-in y filas (8), Rutinas (9), Progreso/Perfil (10), docs (11). Sin huecos.
- Las claves i18n se añaden en la misma tarea que las usa, en los tres locales.
- Review Focus cubierto: cápsula (Task 4 paso 6), drawer (Task 6 pasos 5-6), check-in (Task 8 paso 1), degradados (Task 1 paso 6), tema en caliente (test `native-theme.test.tsx` en Task 2 paso 2 bis).
