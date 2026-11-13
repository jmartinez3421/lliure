# Tarjeta de rutina principal y ajustes en hoja — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que la tarjeta de «Rutina principal» de Hoy enseñe la lista de ejercicios al pulsar un botón, con el CTA a todo el ancho y los ajustes en una hoja inferior que se cierra al aplicar.

**Architecture:** Se extrae la lista de ejercicios a un componente compartido (`ExerciseList`) usado por la tarjeta y por la hoja «¿Por qué?». `RecommendationView` gana un desplegable controlado con estado local y sigue siendo el único sitio con acción primaria. `AdjustDrawer` es una hoja `Modal` nueva que recibe duración y foco como props controladas y avisa a `TodayPage`; ahí se borra el bloque en línea y la confirmación de recálculo.

**Tech Stack:** React 19, HeroUI v3 (`Modal`, `Button`, `Card`, `useOverlayState`), Tailwind v4, i18next (es/ca/en), Vitest + happy-dom + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-13-tarjeta-rutina-principal-design.md`

## Global Constraints

- Toda cadena visible pasa por `t()`; `es`, `ca` y `en` deben tener el mismo juego de claves (los locales están tipados contra `en`).
- Mobile-first 360–430 px; objetivos táctiles ≥ 44 px; solo tokens semánticos (`bg-surface-secondary`, `text-muted`, `border-border`, `text-accent`), sin hex en componentes.
- Una sola acción primaria en Hoy (ADR 0025): solo «Iniciar rutina» puede ser `primary`.
- El desplegable va **después** del CTA; desplegar no debe mover el botón de iniciar.
- El panel cerrado no se renderiza en el DOM; el disparador lleva `aria-expanded` y `aria-controls`.
- `strict`, `verbatimModuleSyntax` (usa `import type`), sin `enum`; imports con `@/`.
- Cierra cada tarea con el test de la tarea en verde; cierra la última con lint + typecheck + test + build.

## Review Focus

- **Rutina sin ejercicios (solo items `label`):** no debe aparecer un botón «Ver los 0 ejercicios» ni un panel vacío. Test en Task 2.
- **Abrir ajustes y cerrar sin tocar nada:** no debe quedar ningún ajuste aplicado ni aparecer el reset. Test en Task 3.
- **Desplegar la lista y luego iniciar la rutina:** el panel no puede quedar abierto al volver a Hoy. Test en Task 2.
- **Ejercicio recomendado sin ficha en el catálogo (id desconocido):** la fila se muestra con el id y **no** es un botón; no revienta. Test en Task 2.
- **Recalcular con la hoja abierta:** la hoja se cierra y no queda una confirmación huérfana. Test en Task 4.

---

### Task 1: Lista de ejercicios compartida

**Files:**
- Create: `src/features/today/ExerciseList.tsx`
- Modify: `src/features/today/RecommendationSheet.tsx:124-166`
- Test: `src/tests/exercise-list.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  type ExerciseListProps = {
    items: RoutineExerciseItem[]
    /** Muestra el resumen del ejercicio bajo el nombre (hoja de detalle). */
    showSummary?: boolean
    onOpenExercise: (exerciseId: string) => void
  }
  export function ExerciseList(props: ExerciseListProps): ReactElement
  ```
- Consumes: `exercisesById` de `@/content`, `localize`, `formatPrescription`.

- [ ] **Step 1: Escribe el test que falla**

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/app/i18n'
import type { RoutineExerciseItem } from '@/domain/routine/types'
import { ExerciseList } from '@/features/today/ExerciseList'

const items: RoutineExerciseItem[] = [
  {
    kind: 'exercise',
    exerciseId: 'cat-camel',
    prescription: {
      mode: 'reps',
      sets: 1,
      value: 6,
      unit: 'reps',
      perSide: false,
    },
  },
  {
    kind: 'exercise',
    exerciseId: 'knee-to-wall',
    prescription: {
      mode: 'duration',
      sets: 1,
      value: 30,
      unit: 'seconds',
      perSide: true,
    },
  },
]

describe('ExerciseList', () => {
  it('renders every exercise and delegates the instructions dialog', async () => {
    await i18n.changeLanguage('es')
    const onOpenExercise = vi.fn()
    render(
      <I18nextProvider i18n={i18n}>
        <ExerciseList items={items} onOpenExercise={onOpenExercise} />
      </I18nextProvider>,
    )

    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    const catCamel = screen.getAllByRole('button', {
      name: /^Ver instrucciones de /,
    })[0]!
    await userEvent.click(catCamel)
    expect(onOpenExercise).toHaveBeenCalledWith('cat-camel')
  })

  it('shows the summary only when requested', async () => {
    await i18n.changeLanguage('es')
    const summary = 'Movilización segmentaria de la columna en flexión y extensión.'
    const { unmount } = render(
      <I18nextProvider i18n={i18n}>
        <ExerciseList items={items} onOpenExercise={() => {}} showSummary />
      </I18nextProvider>,
    )
    expect(screen.getByText(summary)).toBeInTheDocument()
    unmount()

    render(
      <I18nextProvider i18n={i18n}>
        <ExerciseList items={items} onOpenExercise={() => {}} />
      </I18nextProvider>,
    )
    expect(screen.queryByText(summary)).not.toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })
})
```

- [ ] **Step 2: Ejecuta el test y comprueba que falla**

Run: `bun run test src/tests/exercise-list.test.tsx`
Expected: FAIL con `Failed to resolve import "@/features/today/ExerciseList"`.

- [ ] **Step 3: Crea `src/features/today/ExerciseList.tsx`**

Mueve el marcado exacto de las filas de `RecommendationSheet.tsx:124-166` a este componente. La fila del resumen (`exercise.summary`) solo se renderiza cuando `showSummary` es `true`; el resto del marcado (nombre como botón, `aria-label` con `exercises.dialog.open`, dosis con `formatPrescription`, clases de truncado) se conserva sin cambios.

- [ ] **Step 4: Usa el componente en `RecommendationSheet.tsx`**

Sustituye el bloque `<ul>` de ejercicios por:

```tsx
<ExerciseList
  items={exerciseItems}
  showSummary
  onOpenExercise={setOpenExerciseId}
/>
```

Borra de `RecommendationSheet.tsx` los imports que queden sin uso (`formatPrescription`) y la función `exerciseName` si deja de usarse (ojo: sigue usándose en el bloque de `changes`; si es así, se queda).

- [ ] **Step 5: Ejecuta los tests que tocan la hoja**

Run: `bun run test src/tests/exercise-list.test.tsx src/tests/today.test.tsx src/tests/today-recommendation.test.tsx`
Expected: PASS (incluido «opens the exercise instructions from the routine summary»).

- [ ] **Step 6: Commit**

```bash
git add src/features/today/ExerciseList.tsx src/features/today/RecommendationSheet.tsx src/tests/exercise-list.test.tsx
git commit -m "refactor(today): extrae la lista de ejercicios a ExerciseList"
```

---

### Task 2: Desplegable de ejercicios en la tarjeta

**Files:**
- Modify: `src/features/today/RecommendationView.tsx`
- Modify: `src/app/i18n/locales/es.ts`, `ca.ts`, `en.ts` (claves `today.exercises.*`)
- Test: `src/tests/recommendation-view.test.tsx`

**Interfaces:**
- Consumes: `ExerciseList` de Task 1 (`items`, `onOpenExercise`).
- Produces: `RecommendationViewProps` sin `onShortSession`; el resto igual (`recommendation`, `onStart`, `checkIn`, `onOpenWhy`, `onOpenAlternatives`, `onAdjust`, `startVariant`).

- [ ] **Step 1: Añade las claves i18n**

En `src/app/i18n/locales/{es,ca,en}.ts`, dentro de `today`, después de `session`:

```ts
// es
exercises: {
  show: 'Ver los {{count}} ejercicios',
  hide: 'Ocultar ejercicios',
},
// ca
exercises: {
  show: 'Veure els {{count}} exercicis',
  hide: 'Amagar exercicis',
},
// en
exercises: {
  show: 'Show the {{count}} exercises',
  hide: 'Hide exercises',
},
```

- [ ] **Step 2: Escribe los tests que fallan**

En `src/tests/recommendation-view.test.tsx`, amplía el fixture `recommendation.primary.items` con dos ejercicios reales del catálogo (`cat-camel`, `knee-to-wall`). Para los casos que necesitan una rutina sin ejercicios, define aparte:

```tsx
const withoutExercises: Recommendation = {
  ...recommendation,
  primary: { ...recommendation.primary!, items: [] },
}
```

Añade estos casos:

```tsx
it('shows the exercises inline and hides them again', async () => {
  // render con onStart=vi.fn()
  const trigger = screen.getByRole('button', { name: 'Ver los 2 ejercicios' })
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await userEvent.click(trigger)
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByRole('button', { name: 'Ocultar ejercicios' })).toBeInTheDocument()
  expect(screen.getAllByRole('listitem')).toHaveLength(2)
  await userEvent.click(screen.getByRole('button', { name: 'Ocultar ejercicios' }))
  expect(screen.queryAllByRole('listitem')).toHaveLength(0)
})

it('closes the exercises when the session starts', async () => {
  // render con onStart=vi.fn()
  await userEvent.click(screen.getByRole('button', { name: 'Ver los 2 ejercicios' }))
  await userEvent.click(screen.getByRole('button', { name: 'Iniciar rutina' }))
  expect(screen.queryAllByRole('listitem')).toHaveLength(0)
})

it('does not offer the exercise list without exercises', async () => {
  // render con items: [] (fixture actual sin items)
  expect(screen.queryByRole('button', { name: /ejercicios$/ })).not.toBeInTheDocument()
})

it('renders an unknown exercise as plain text, not a button', async () => {
  // fixture con items: [{ kind: 'exercise', exerciseId: 'no-existe', prescription: {...} }]
  expect(screen.getByText('no-existe')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /^Ver instrucciones de no-existe$/ })).not.toBeInTheDocument()
})

it('titles the routine by its purpose when it has no name', async () => {
  // sin checkIn → 'Recuperación y movilidad'
  // con checkIn={baselineCheckIn({ id: 'test', createdAt: new Date().toISOString(), availableMinutes: 10, activity: 'crossfit' })}
  //   → 'Preparación para tu sesión'
  expect(screen.getByText('Recuperación y movilidad')).toBeInTheDocument()
})

it('has no accessibility violations with the list expanded', async () => {
  // render + click 'Ver los 2 ejercicios' + axe(container, { rules: { 'color-contrast': { enabled: false } } })
})

it('no longer offers the five-minute shortcut', async () => {
  expect(screen.queryByRole('button', { name: 'Tengo 5 min' })).not.toBeInTheDocument()
})
```

Para el chequeo de axe, importa `axe` de `vitest-axe` y compara `results.violations` con `[]`, igual que `src/tests/a11y.test.tsx`.

- [ ] **Step 3: Ejecuta los tests y comprueba que fallan**

Run: `bun run test src/tests/recommendation-view.test.tsx`
Expected: FAIL (no existe el botón «Ver los 2 ejercicios»; sigue existiendo «Tengo 5 min»).

- [ ] **Step 4: Implementa los cambios en `RecommendationView.tsx`**

1. **Quita `onShortSession`** de `RecommendationViewProps` y de la desestructuración, y borra el botón `today.session.short` del bloque de chips. Ajusta la condición del bloque a `contextChips.length > 0 || onAdjust`.
2. **Quita el chip de minutos** (`checkIn?.availableMinutes`); deja `contextChips` solo con la actividad.
3. **Importa** `useState` de `react`, `CaretDownIcon` de `@/components/ui/icons`, `ExerciseInstructionsDialog` de `@/components/ui/ExerciseInstructionsDialog` y `ExerciseList` de `./ExerciseList`.
4. **Título por propósito**:
   ```tsx
   const hasActivity =
     checkIn?.nextActivity !== undefined && checkIn.nextActivity.kind !== 'rest'
   const title = primary.title
     ? localize(primary.title, locale)
     : t(hasActivity ? 'plan.routine.preSport' : 'plan.routine.recovery')
   ```
   Sustituye el `SectionTitle` por `{title}`.
5. **CTA a todo el ancho**: añade `w-full` a la clase del `Button`.
6. **Desplegable** después del CTA, solo si `exerciseItems.length > 0`:
   ```tsx
   const [showExercises, setShowExercises] = useState(false)
   const [openExerciseId, setOpenExerciseId] = useState<string | null>(null)
   ```
   - `<button type="button" aria-expanded={showExercises} aria-controls="today-session-exercises">` con `min-h-11 w-full rounded-xl border border-border bg-surface-secondary px-3 text-sm font-medium`, texto `showExercises ? t('today.exercises.hide') : t('today.exercises.show', { count: exerciseItems.length })` y `CaretDownIcon` de `@/components/ui/icons` (`className="ml-auto h-3.5 w-3.5 text-muted transition-transform"`, rotado con `rotate-180` cuando está abierto).
   - Debajo, solo cuando `showExercises`: `<div id="today-session-exercises"><ExerciseList items={exerciseItems} onOpenExercise={setOpenExerciseId} /></div>`.
7. **Cerrar al iniciar**: el `onPress` del CTA pasa a
   ```tsx
   onPress={() => {
     setShowExercises(false)
     onStart(primary)
   }}
   ```
8. **Diálogo**: renderiza `<ExerciseInstructionsDialog exerciseId={openExerciseId} onClose={() => setOpenExerciseId(null)} />` al final del componente (igual que `RecommendationSheet.tsx:276-279`).

- [ ] **Step 5: Ejecuta los tests y comprueba que pasan**

Run: `bun run test src/tests/recommendation-view.test.tsx src/tests/today-recommendation.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/features/today/RecommendationView.tsx src/app/i18n/locales src/tests/recommendation-view.test.tsx
git commit -m "feat(today): desplegable de ejercicios en la tarjeta de rutina"
```

---

### Task 3: Hoja de ajustes

**Files:**
- Create: `src/features/today/AdjustDrawer.tsx`
- Modify: `src/app/i18n/locales/es.ts`, `ca.ts`, `en.ts` (claves `today.adjust.*`)
- Test: `src/tests/adjust-drawer.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  type AdjustDrawerProps = {
    isOpen: boolean
    onOpenChange: (open: boolean) => void
    minutes?: number
    onMinutesChange: (minutes: number | undefined) => void
    focusGoal?: Goal
    onFocusGoalChange: (goal: Goal | undefined) => void
    onReset: () => void
    onRecalculate: () => void
    /** Resultado en vivo para el subtítulo; se omite si no hay rutina. */
    result?: { minutes: number; exercises: number }
  }
  export function AdjustDrawer(props: AdjustDrawerProps): ReactElement
  ```
- Consumes: `today.adjust.*`, `enums.goals.*`, `Modal`/`useOverlayState` de `@heroui/react`.

- [ ] **Step 1: Añade las claves i18n**

Dentro de `today.adjust` en los tres locales:

```ts
// es
adjust: {
  title: 'Ajustar la recomendación',
  minutes: '{{count}} min',
  done: 'Hecho',
  reset: 'Usar mi duración habitual',
  recalculate: 'Recalcular con mis datos',
  appliedHint: 'Se aplica al momento',
},
// ca
adjust: {
  title: 'Ajustar la recomendació',
  minutes: '{{count}} min',
  done: 'Fet',
  reset: 'Fer servir la meva durada habitual',
  recalculate: 'Recalcular amb les meves dades',
  appliedHint: "S'aplica a l'instant",
},
// en
adjust: {
  title: 'Adjust the recommendation',
  minutes: '{{count}} min',
  done: 'Done',
  reset: 'Use my usual duration',
  recalculate: 'Recalculate with my data',
  appliedHint: 'Applies immediately',
},
```

- [ ] **Step 2: Escribe el test que falla**

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/app/i18n'
import { AdjustDrawer } from '@/features/today/AdjustDrawer'

function renderDrawer(overrides: Partial<Parameters<typeof AdjustDrawer>[0]> = {}) {
  const props = {
    isOpen: true,
    onOpenChange: vi.fn(),
    onMinutesChange: vi.fn(),
    onFocusGoalChange: vi.fn(),
    onReset: vi.fn(),
    onRecalculate: vi.fn(),
    result: { minutes: 10, exercises: 5 },
    ...overrides,
  }
  render(
    <I18nextProvider i18n={i18n}>
      <AdjustDrawer {...props} />
    </I18nextProvider>,
  )
  return props
}

describe('AdjustDrawer', () => {
  it('applies the duration and the focus as you tap', async () => {
    await i18n.changeLanguage('es')
    const props = renderDrawer({ minutes: 10 })
    await userEvent.click(screen.getByRole('button', { name: '15 min' }))
    expect(props.onMinutesChange).toHaveBeenCalledWith(15)
    await userEvent.click(screen.getByRole('button', { name: 'Recuperación' }))
    expect(props.onFocusGoalChange).toHaveBeenCalledWith('recovery')
  })

  it('closes with Done and with Recalculate', async () => {
    await i18n.changeLanguage('es')
    const props = renderDrawer()
    await userEvent.click(screen.getByRole('button', { name: 'Hecho' }))
    expect(props.onOpenChange).toHaveBeenCalledWith(false)
    await userEvent.click(screen.getByRole('button', { name: 'Recalcular con mis datos' }))
    expect(props.onRecalculate).toHaveBeenCalledTimes(1)
  })

  it('offers the reset only when something is adjusted', async () => {
    await i18n.changeLanguage('es')
    const { unmount } = render(
      <I18nextProvider i18n={i18n}>
        <AdjustDrawer isOpen onOpenChange={vi.fn()} onMinutesChange={vi.fn()} onFocusGoalChange={vi.fn()} onReset={vi.fn()} onRecalculate={vi.fn()} />
      </I18nextProvider>,
    )
    expect(screen.queryByRole('button', { name: 'Usar mi duración habitual' })).not.toBeInTheDocument()
    unmount()

    const props = renderDrawer({ minutes: 10 })
    await userEvent.click(screen.getByRole('button', { name: 'Usar mi duración habitual' }))
    expect(props.onReset).toHaveBeenCalledTimes(1)
  })
})
```

- [ ] **Step 3: Ejecuta el test y comprueba que falla**

Run: `bun run test src/tests/adjust-drawer.test.tsx`
Expected: FAIL con `Failed to resolve import "@/features/today/AdjustDrawer"`.

- [ ] **Step 4: Crea `src/features/today/AdjustDrawer.tsx`**

- Copia el esqueleto de `Modal` de `RecommendationSheet.tsx:82-95` (`Modal`, `Backdrop`, `Container placement="bottom" scroll="inside"`, `Dialog`, `Header` con `Modal.CloseTrigger`).
- Estado: `const state = useOverlayState({ isOpen, onOpenChange })`.
- Encabezado: `today.adjust.title` y subtítulo `t('today.adjust.appliedHint')` + `t('recommendation.minutes', { count: result.minutes })` + `recommendation.exercises` cuando hay `result`.
- Duración: `const MINUTES = [5, 10, 15, 20]`; botones con `aria-pressed={minutes === value}`, `min-h-11`, clases activas `border-accent bg-accent-soft font-semibold text-accent` y pasivas `border-border text-muted` (las mismas de `TodayPage.tsx:526-541`), `onClick={() => onMinutesChange(value)}`.
- Foco: `const FOCUS_GOALS: Goal[] = ['general-mobility', 'recovery', 'end-range-strength']`; `aria-pressed={focusGoal === goal}` y `onClick={() => onFocusGoalChange(focusGoal === goal ? undefined : goal)}`.
- `const hasAdjustments = minutes !== undefined || focusGoal !== undefined`.
- Botón `done` a todo el ancho: `onPress={() => onOpenChange(false)}`.
- Reset, solo si `hasAdjustments`: botón de texto `today.adjust.reset` → `onReset()`.
- Al pie, enlaces de texto `today.adjust.recalculate` → `onRecalculate()`.

- [ ] **Step 5: Ejecuta el test y comprueba que pasa**

Run: `bun run test src/tests/adjust-drawer.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/features/today/AdjustDrawer.tsx src/app/i18n/locales src/tests/adjust-drawer.test.tsx
git commit -m "feat(today): hoja inferior de ajustes de la recomendación"
```

---

### Task 4: Cableado en Hoy y limpieza

**Files:**
- Modify: `src/features/today/TodayPage.tsx:105-605`
- Modify: `src/app/i18n/locales/{es,ca,en}.ts` (baja de claves)
- Test: `src/tests/today.test.tsx:159-216`

**Interfaces:**
- Consumes: `AdjustDrawer` de Task 3 (`isOpen`, `onOpenChange`, `minutes`, `onMinutesChange`, `focusGoal`, `onFocusGoalChange`, `onReset`, `onRecalculate`, `result`).
- Consumes: `RecommendationView` de Task 2 (sin `onShortSession`).

- [ ] **Step 1: Actualiza los tests de Hoy**

1. En «lets you adjust duration and focus…», conserva las aserciones actuales (los chips siguen siendo botones con `aria-pressed`) y añade al principio `expect(await screen.findByRole('dialog')).toBeInTheDocument()`.
2. Sustituye «lets you recalculate the routine with a confirmation» por:

```tsx
it('closes the adjust sheet after recalculating', async () => {
  await renderToday()
  await submitCheckIn()
  await screen.findByRole('button', { name: 'Iniciar rutina' })

  await userEvent.click(screen.getByRole('button', { name: 'Ajustar' }))
  const sheet = await screen.findByRole('dialog')
  await userEvent.click(
    within(sheet).getByRole('button', { name: 'Recalcular con mis datos' }),
  )
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  )
  expect(
    screen.getByRole('button', { name: /Check-in hecho/ }),
  ).toBeInTheDocument()
})
```

Añade `waitFor` al import de `@testing-library/react`.

- [ ] **Step 2: Ejecuta los tests y comprueba que fallan**

Run: `bun run test src/tests/today.test.tsx`
Expected: FAIL (la confirmación ya no existe y la hoja no se cierra).

- [ ] **Step 3: Cablea `TodayPage.tsx`**

1. Borra el estado `confirmingRecalc`.
2. Borra el bloque `{adjustOpen ? (…) : null}` (`TodayPage.tsx:520-581`) y la tarjeta `{confirmingRecalc ? (…) : null}` (`:583-603`).
3. Bajo `RecommendationView`, dentro del mismo `div`, renderiza:

```tsx
<AdjustDrawer
  isOpen={adjustOpen}
  onOpenChange={setAdjustOpen}
  minutes={minutesOverride}
  onMinutesChange={setMinutesOverride}
  focusGoal={focusGoal}
  onFocusGoalChange={setFocusGoal}
  onReset={resetAdjust}
  onRecalculate={recalculate}
  result={
    recommendation.primary
      ? {
          minutes: recommendation.primary.estimatedMinutes,
          exercises: recommendation.primary.items.filter(
            (item) => item.kind === 'exercise',
          ).length,
        }
      : undefined
  }
/>
```

4. Cambia `onAdjust` a `() => setAdjustOpen(true)` y **quita `onShortSession`** del `RecommendationView`.
5. Añade:

```tsx
function resetAdjust() {
  setMinutesOverride(undefined)
  setFocusGoal(undefined)
}

function recalculate() {
  setAdjustOpen(false)
  loadData()
}
```

y borra el `setConfirmingRecalc(false)` del `recalculate` actual.

- [ ] **Step 4: Baja las claves que ya no se usan**

Elimina de los tres locales: `today.session.short`, `recommendation.recalculate`, `recommendation.recalculateConfirm`, `recommendation.recalculateYes`, `recommendation.recalculateNo`. Comprueba antes que no queda ninguna referencia:

Run: `grep -rn "today.session.short\|recommendation.recalculate" src`
Expected: sin resultados en `src/`.

- [ ] **Step 5: Ejecuta la batería completa**

Run: `bun run test`
Expected: PASS, incluidos `today.test.tsx`, `today-recommendation.test.tsx`, `recommendation-view.test.tsx`, `exercise-list.test.tsx`, `adjust-drawer.test.tsx` e `i18n-keys.test.ts`.

- [ ] **Step 6: Commit**

```bash
git add src/features/today/TodayPage.tsx src/app/i18n/locales src/tests/today.test.tsx
git commit -m "feat(today): ajustes en hoja y cierre tras recalcular"
```

---

### Task 5: Cierre verde

**Files:** ninguno nuevo; solo verificación.

- [ ] **Step 1: Lint**

Run: `bun run lint`
Expected: sin errores.

- [ ] **Step 2: Tipos**

Run: `bun run typecheck`
Expected: sin errores (ojo a `onShortSession` huérfano y a claves i18n sobrantes o faltantes).

- [ ] **Step 3: Formato**

Run: `bun run format:check`
Expected: sin cambios pendientes. Si falla: `bun run format` y vuelve a comprobar.

- [ ] **Step 4: Build**

Run: `bun run build`
Expected: `tsc -b`, `content:validate` y `vite build` en verde.

- [ ] **Step 5: Commit final si el formato tocó algo**

```bash
git add -A
git commit -m "chore: formato tras la tarjeta de rutina y ajustes en hoja"
```
