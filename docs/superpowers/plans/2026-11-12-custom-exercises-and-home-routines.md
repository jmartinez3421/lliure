# Ejercicios propios y «Tus rutinas» — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** permitir crear, editar y borrar ejercicios propios multilingües, usarlos en rutinas y en el reproductor, mostrarlos en Progreso y ofrecer en Hoy hasta cuatro rutinas favoritas, sin que los ejercicios propios entren nunca en el recomendador.

**Architecture:** los ejercicios propios viven en una tabla Dexie nueva detrás de `ExerciseRepository`; un `ExerciseCatalogProvider` mezcla catálogo de fábrica + propios y lo expone por contexto. Las pantallas consumidoras resuelven por ese hook; Hoy y el motor de recomendación siguen recibiendo solo el catálogo de fábrica. El formulario es un componente único reutilizado como página y como modal del constructor, con pestañas de idioma adaptadas de SnapQr.

**Tech Stack:** Vite 8 + React 19 + TypeScript 6 strict, Dexie 4, HeroUI v3, i18next, Vitest 5 (happy-dom), Bun, oxlint, Prettier.

**Spec:** `docs/superpowers/specs/2026-11-12-custom-exercises-and-home-routines-design.md`

## Global Constraints

- Usar **Bun**: `bun run …`, `bunx …`; no npm/yarn/pnpm.
- TypeScript `strict`, `verbatimModuleSyntax` (`import type`), `erasableSyntaxOnly` (sin `enum`/`namespace`/parameter properties).
- No usar `baseUrl`; los aliases `@/` y `$/` ya existen.
- El dominio no conoce React, HeroUI, Capacitor ni persistencia.
- `SCHEMA_VERSION` sube a **13** y `EXPORT_SCHEMA_VERSION` a **3**.
- Los ejercicios propios **nunca** se pasan a `generateRecommendation` ni a `planDay`; Hoy y el motor usan solo `exercises` de `@/content`.
- Toda cadena visible nueva va en `es`, `ca` y `en`; los tres locales deben tener exactamente el mismo conjunto de claves.
- No usar `localStorage`; los datos de usuario pasan por Dexie y sus puertos.
- No duplicar `estimateRoutineMinutes`, `formatPrescription`, `buildPlayerPlan`, `useStartSession`, `localize`/`localizeList`.
- UI mobile-first, objetivos táctiles ≥ 44 px, tokens semánticos, sin hex en componentes.
- Cada tarea termina con sus tests, `bun run lint`, `bun run typecheck` y commit. El cierre corre todos los gates.

## Review Focus

Fallos que más probablemente lleguen al usuario y test que los fija:

1. **Un ejercicio propio se cuela en la recomendación de Hoy.** Test: con un ejercicio propio que coincide con todo, la recomendación de Hoy no muestra su nombre (Task 9).
2. **Borrar un ejercicio deja rutinas o favoritos apuntando a un id inexistente.** Test: `deleteCustom` y `clearCustom` limpian rutinas y favoritos en una transacción, sin tocar sesiones (Task 2 y Task 6).
3. **El reproductor no encuentra el ejercicio propio y muestra el id o una pantalla vacía.** Test: una sesión con id propio muestra nombre e instrucciones; un plan sin ejercicios no arranca (Task 8).
4. **Faltan traducciones y la UI catalana muestra huecos en vez de caer al español.** Test: crear solo en español, cambiar a `ca` y ver el texto español en ficha y biblioteca (Tasks 5 y 6).
5. **Borrar la categoría de datos o importar un backup rompe el esquema o deja referencias.** Test: export/import con `customExercises`, import antiguo sin la clave y borrado masivo en `/data` (Task 10).

---

## Estructura de archivos

| Archivo | Responsabilidad |
|---|---|
| `src/domain/exercise/custom.ts` (nuevo) | Tipo `CustomExercise`, borrador, validación pura y constructores |
| `src/domain/exercise/prescription.ts` | Mapa unidad↔modo reutilizable por el formulario |
| `src/application/ports/repositories.ts` | CRUD de ejercicios propios en `ExerciseRepository` |
| `src/infrastructure/persistence/dexie/db.ts` | Tabla `customExercises`, esquema v13 y migración |
| `src/infrastructure/persistence/dexie/repositories.ts` | Repositorio combinado y cascadas atómicas |
| `src/infrastructure/persistence/createRepositories.ts` | Inyectar el repositorio con la base de datos |
| `src/app/providers/exerciseCatalog.ts` (nuevo) | Contexto y hook tolerante |
| `src/app/providers/ExerciseCatalogProvider.tsx` (nuevo) | Carga y mezcla del catálogo |
| `src/app/providers/AppProviders.tsx` | Montar el provider |
| `src/components/ui/LanguageTabs.tsx` (nuevo) | Pestañas es/ca/en con estado de completado |
| `src/features/exercises/CustomExerciseForm.tsx` (nuevo) | Formulario editorial reutilizable |
| `src/features/exercises/CustomExerciseEditorPage.tsx` (nuevo) | Rutas de alta y edición |
| `src/features/exercises/CustomExerciseDialog.tsx` (nuevo) | Modal reutilizable desde el constructor |
| `src/features/exercises/ExercisesPage.tsx` | Entrada, filtro «Solo míos» y distintivo |
| `src/features/exercises/ExerciseDetailPage.tsx` | Ficha propia, aviso, editar y borrar |
| `src/components/ui/ExerciseInstructionsDialog.tsx` | Resolver instrucciones con catálogo combinado |
| `src/features/routines/RoutineBuilderPage.tsx` | Selector y modal de creación |
| `src/features/routines/RoutineDetailPage.tsx` | Resolver propios y bloquear rutinas vacías |
| `src/features/player/PlayerPage.tsx`, `usePlayer.ts` | Resolver propios y guarda de plan vacío |
| `src/features/progress/TrendsSection.tsx`, `ProgressionSection.tsx` | Resolver propios en Progreso |
| `src/features/today/YourRoutines.tsx` (nuevo) | Sección «Tus rutinas» |
| `src/features/today/TodayPage.tsx` | Montar la sección |
| `src/features/data/DataPage.tsx` | Categoría de borrado y recuento |
| `src/application/ports/export-import.ts`, `src/application/services/export-import.ts`, `src/infrastructure/persistence/dexie/export-import.ts` | Export/import de propios |
| `src/app/router/routes.tsx` | Rutas nuevas |
| `src/app/i18n/locales/{es,ca,en}.ts` | Claves nuevas |
| `src/tests/*` | Tests por tarea |
| `docs/adr/0038-ejercicios-propios-y-rutinas-favoritas.md` (nuevo) | Decisión |
| `AGENTS.md`, `docs/ARCHITECTURE.md` | Documentación de arquitectura |

---

## Task 1: Modelo y validación pura

**Files:**
- Create: `src/domain/exercise/custom.ts`
- Modify: `src/domain/exercise/prescription.ts`
- Test: `src/tests/custom-exercise.test.ts`

**Interfaces:**
- Consumes: `Exercise`, `Prescription`, `PrescriptionMode`, `PrescriptionUnit`, `LocalizedText`, `LocalizedList`, `BodyRegion`, `Equipment`, `Goal`, `Method`, `SupportedLocale`.
- Produces:
  ```ts
  export type CustomExercise = Exercise & {
    createdAt: string
    updatedAt: string
  }

  export type CustomExerciseDraft = {
    name: LocalizedText
    summary: LocalizedText
    instructions: LocalizedList
    cues: LocalizedList
    commonMistakes: LocalizedList
    stopSignals: LocalizedList
    regions: BodyRegion[]
    methods: Method[]
    equipment: Equipment[]
    goals: Goal[]
    defaultPrescription: Prescription
    impact?: Exercise['impact']
    complexity?: Exercise['complexity']
    unilateral: boolean
  }

  export type CustomExerciseIssue =
    | 'name'
    | 'summary'
    | 'instructions'
    | 'stopSignals'
    | 'regions'
    | 'methods'
    | 'prescription'

  export const PRESCRIPTION_UNIT_BY_MODE: Record<PrescriptionMode, PrescriptionUnit>

  export function prescriptionWithMode(prescription: Prescription, mode: PrescriptionMode): Prescription
  export function validateCustomExerciseDraft(draft: CustomExerciseDraft): CustomExerciseIssue[]
  export function isLocaleComplete(draft: CustomExerciseDraft, locale: SupportedLocale): boolean
  export function buildCustomExercise(
    draft: CustomExerciseDraft,
    options: { id: string; createdAt: string; updatedAt: string },
  ): CustomExercise
  export function draftFromCustomExercise(exercise: CustomExercise): CustomExerciseDraft
  ```

- [ ] **Step 1: Write the failing test**

Create `src/tests/custom-exercise.test.ts` with a `minimalDraft()` helper and these assertions:

```ts
it('reports every missing required field', () => {
  expect(
    validateCustomExerciseDraft({
      ...minimalDraft(),
      name: { es: '  ' },
      summary: { es: '' },
      instructions: { es: [] },
      stopSignals: { es: [] },
      regions: [],
      methods: [],
    }),
  ).toEqual(['name', 'summary', 'instructions', 'stopSignals', 'regions', 'methods'])
})

it('builds safe defaults and leaves missing locales undefined', () => {
  const exercise = buildCustomExercise(
    { ...minimalDraft(), name: { es: 'Mi ejercicio' } },
    { id: 'custom-1', createdAt: '2026-01-01', updatedAt: '2026-01-01' },
  )
  expect(exercise.slug).toBe('custom-1')
  expect(exercise.sports).toEqual(['general'])
  expect(exercise.timing).toEqual(['dedicated'])
  expect(exercise.evidence).toEqual([])
  expect(exercise.media).toEqual([])
  expect(exercise.name).toEqual({ es: 'Mi ejercicio' })
  expect(exercise.defaultPrescription.unit).toBe('seconds')
})
```

Also test `isLocaleComplete` (es true / ca false with only `es`), `prescriptionWithMode` (changes unit to `meters` for `distance`), `validateCustomExerciseDraft` rejects `sets: 0`, and `draftFromCustomExercise(buildCustomExercise(draft, …))` equals the draft.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test -- src/tests/custom-exercise.test.ts`
Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement the domain module**

`validateCustomExerciseDraft` trims Spanish strings and treats a list as present only if it has at least one non-empty trimmed item. Prescription is valid when `sets >= 1 && value >= 1 && prescriptionMatchesMode(prescription)`.

`buildCustomExercise` copies the draft and fills: `slug = id`, `version = 1`, `aliases: []`, `sports: ['general']`, `timing: ['dedicated']`, `movements: []`, `regressions/progressions/alternatives: []`, `contraindicationTags: []`, `evidence: []`, `media: []`; leaves `capacities/actions/phases/externalResources` undefined; uses `equipment.length > 0 ? equipment : ['none']`.

`PRESCRIPTION_UNIT_BY_MODE` is `{ reps: 'reps', duration: 'seconds', breaths: 'breaths', distance: 'meters' }`; refactor `prescriptionMatchesMode` to use it.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run test -- src/tests/custom-exercise.test.ts`
Expected: PASS.

- [ ] **Step 5: Run lint and typecheck**

Run: `bun run lint && bun run typecheck`
Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add src/domain/exercise/custom.ts src/domain/exercise/prescription.ts src/tests/custom-exercise.test.ts
git commit -m "feat: add custom exercise domain model"
```

---

## Task 2: Persistencia v13 y cascadas

**Files:**
- Modify: `src/infrastructure/persistence/dexie/db.ts`
- Modify: `src/application/ports/repositories.ts`
- Modify: `src/infrastructure/persistence/dexie/repositories.ts`
- Modify: `src/infrastructure/persistence/createRepositories.ts`
- Test: `src/tests/custom-exercise-persistence.test.ts`
- Modify: `src/tests/persistence.test.ts`

**Interfaces:**
- Consumes: `CustomExercise` from Task 1; `LliureDatabase`; `nowIso`.
- Produces: `ExerciseRepository` with `listCustom`, `getCustomById`, `saveCustom`, `deleteCustom`, `clearCustom`; `createExerciseRepository(db: LliureDatabase): ExerciseRepository`; `LliureDatabase.customExercises: Table<CustomExercise, string>`; `SCHEMA_VERSION = 13`.

- [ ] **Step 1: Write the failing test**

Create `src/tests/custom-exercise-persistence.test.ts` (`fake-indexeddb/auto`) with:

```ts
it('keeps factory list untouched and stores custom exercises separately', async () => {
  const repos = createRepositories(db)
  expect(await repos.exercises.list()).toHaveLength(118)
  expect(await repos.exercises.listCustom()).toEqual([])
  await repos.exercises.saveCustom(exercise)
  expect(await repos.exercises.listCustom()).toHaveLength(1)
  expect(await repos.exercises.list()).toHaveLength(118)
})
```

Add a cascade test: save a custom routine with items `[contentExercise, customExercise]`, add a favorite `{ refType: 'exercise', refId: customId }` and a session whose completed item uses the custom id. Call `deleteCustom(customId)` and assert: custom gone, routine has only the content item, routine `updatedAt` changed, favorite gone, session still present with the custom id. Call `clearCustom()` with two customs and assert both removed and all references cleaned.

Also update `src/tests/persistence.test.ts` migration assertion to append `'013_custom_exercises'`.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test -- src/tests/custom-exercise-persistence.test.ts src/tests/persistence.test.ts`
Expected: FAIL because the methods/table do not exist.

- [ ] **Step 3: Implement schema and repository**

In `db.ts`: import `CustomExercise`, add `customExercises!: Table<CustomExercise, string>`, set `SCHEMA_VERSION = 13`, append `'013_custom_exercises'` to `MIGRATIONS`, and add:

```ts
this.version(13).stores({
  customExercises: 'id, updatedAt',
})
```

In `repositories.ts`: replace `createContentExerciseRepository` with `createExerciseRepository(db)`. `list`/`getById` keep returning factory content only. `listCustom` orders by `updatedAt` reverse. `deleteCustom(id)` and `clearCustom()` run a single `db.transaction('rw', [db.customExercises, db.customRoutines, db.favorites], …)`: filter items whose `kind === 'exercise'` and `exerciseId` matches, set `routine.updatedAt = nowIso()` only when changed, and delete matching `refType === 'exercise'` favorites via `db.favorites.bulkDelete(ids)`. `clearCustom` first reads ids, clears the table, then filters. Do not touch `sessions`.

In `createRepositories.ts`: `exercises: createExerciseRepository(db)`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun run test -- src/tests/custom-exercise-persistence.test.ts src/tests/persistence.test.ts`
Expected: PASS.

- [ ] **Step 5: Run lint and typecheck**

Run: `bun run lint && bun run typecheck`
Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add src/infrastructure/persistence src/application/ports/repositories.ts src/tests/custom-exercise-persistence.test.ts src/tests/persistence.test.ts
git commit -m "feat: persist custom exercises with cascade delete"
```

---

## Task 3: Catálogo combinado en contexto

**Files:**
- Create: `src/app/providers/exerciseCatalog.ts`
- Create: `src/app/providers/ExerciseCatalogProvider.tsx`
- Modify: `src/app/providers/AppProviders.tsx`
- Test: `src/tests/exercise-catalog.test.tsx`

**Interfaces:**
- Consumes: `exercises`, `exercisesById` from `@/content`; `useRepositoriesOrNull`.
- Produces:
  ```ts
  export type ExerciseCatalogValue = {
    exercises: Exercise[]
    byId: ReadonlyMap<string, Exercise>
    custom: CustomExercise[]
    isCustom: (id: string) => boolean
    loading: boolean
    reload: () => Promise<void>
  }
  export const ExerciseCatalogContext: Context<ExerciseCatalogValue | null>
  export function useExerciseCatalog(): ExerciseCatalogValue
  export function ExerciseCatalogProvider(props: { children: ReactNode }): ReactNode
  ```

- [ ] **Step 1: Write the failing test**

Create `src/tests/exercise-catalog.test.tsx`. Seed a custom exercise, render `AppProviders` with a probe using `useExerciseCatalog`, then:

```ts
expect(await screen.findByText('custom-1')).toBeInTheDocument()
expect(screen.getByText('custom')).toBeInTheDocument()
expect(screen.getByText('118')).toBeInTheDocument()
```

Probe renders `catalog.byId.get('custom-1')?.name.es`, `catalog.isCustom('custom-1')`, and `String(catalog.exercises.length)`.

Add a second test rendering the same probe **without** provider: it must render content-only (`isCustom` false, 118 exercises) instead of throwing.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test -- src/tests/exercise-catalog.test.tsx`
Expected: FAIL because the provider/hook do not exist.

- [ ] **Step 3: Implement context and provider**

`exerciseCatalog.ts` holds the context and the hook. Define a module-level fallback value built from `exercises`/`exercisesById` with `custom: []`, `isCustom: () => false`, `loading: false`, `reload: async () => {}`; return it when there is no provider.

`ExerciseCatalogProvider` uses `useRepositoriesOrNull()`, keeps `custom` and `loading` state, loads `repositories.exercises.listCustom()` in an effect (cleanup flag), catches errors as empty, and exposes `reload` with `useCallback`. Memoize `byId` and `isCustom` from `exercises + custom`. Mount it directly inside `PersistenceProvider` in `AppProviders` so all routes see it.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run test -- src/tests/exercise-catalog.test.tsx`
Expected: PASS.

- [ ] **Step 5: Run lint and typecheck**

Run: `bun run lint && bun run typecheck`
Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add src/app/providers src/tests/exercise-catalog.test.tsx
git commit -m "feat: expose merged exercise catalog"
```

---

## Task 4: Editor de idiomas y claves i18n

**Files:**
- Create: `src/components/ui/LanguageTabs.tsx`
- Modify: `src/app/i18n/locales/es.ts`
- Modify: `src/app/i18n/locales/ca.ts`
- Modify: `src/app/i18n/locales/en.ts`
- Test: `src/tests/language-tabs.test.tsx`

**Interfaces:**
- Consumes: `Tabs`, `ProgressBar` de `@heroui/react`; `SUPPORTED_LOCALES`, `SupportedLocale`; `useTranslation`.
- Produces:
  ```ts
  export type LanguageTabsProps = {
    selectedKey: SupportedLocale
    onSelectionChange: (locale: SupportedLocale) => void
    getComplete: (locale: SupportedLocale) => boolean
    hasError?: boolean
    ariaLabel: string
    renderPanel: (locale: SupportedLocale) => ReactNode
  }
  export function LanguageTabs(props: LanguageTabsProps): ReactNode
  export function LanguageProgress(props: { completed: number; total: number }): ReactNode
  ```

- [ ] **Step 1: Write the failing test**

Create `src/tests/language-tabs.test.tsx` inside `AppProviders`:

```ts
it('shows locale state and reports selection', async () => {
  const onChange = vi.fn()
  render(<LanguageTabs selectedKey="es" onSelectionChange={onChange}
    getComplete={(code) => code === 'es'} ariaLabel="Idiomas"
    renderPanel={(code) => <p>panel {code}</p>} />)
  expect(screen.getAllByRole('tab')).toHaveLength(3)
  expect(screen.getByText('Traducción completa')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('tab', { name: /Català/ }))
  expect(onChange).toHaveBeenCalledWith('ca')
})

it('reports how many locales are complete', () => {
  render(<LanguageProgress completed={2} total={3} />)
  expect(screen.getByText('2 de 3 idiomas completos')).toBeInTheDocument()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test -- src/tests/language-tabs.test.tsx`
Expected: FAIL because component/keys do not exist.

- [ ] **Step 3: Add i18n keys**

Add the following top-level group to `en`, `ca`, `es` (same key set). Values:

| Key | es | ca | en |
|---|---|---|---|
| `customExercises.title` | Ejercicio propio | Exercici propi | Custom exercise |
| `customExercises.newTitle` | Nuevo ejercicio propio | Nou exercici propi | New custom exercise |
| `customExercises.editTitle` | Editar ejercicio propio | Edita l'exercici propi | Edit custom exercise |
| `customExercises.new` | Nuevo ejercicio | Nou exercici | New exercise |
| `customExercises.mine` | Solo míos | Només meus | My exercises only |
| `customExercises.own` | Propio | Propi | Custom |
| `customExercises.unreviewed` | Ejercicio propio · no revisado | Exercici propi · no revisat | Custom exercise · not reviewed |
| `customExercises.warning` | Los ejercicios propios no se revisan ni se recomiendan automáticamente. Úsalos solo en tus rutinas y bajo tu responsabilidad. | Els exercicis propis no es revisen ni es recomanen automàticament. Fes-los servir només a les teves rutines i sota la teva responsabilitat. | Custom exercises are not reviewed or recommended automatically. Use them only in your own routines and under your own responsibility. |
| `customExercises.description` | Descripción | Descripció | Description |
| `customExercises.classification` | Clasificación | Classificació | Classification |
| `customExercises.extra` | Detalles opcionales | Detalls opcionals | Optional details |
| `customExercises.name` | Nombre | Nom | Name |
| `customExercises.summary` | Resumen | Resum | Summary |
| `customExercises.instructionsHelp` | Una instrucción por línea. | Una instrucció per línia. | One step per line. |
| `customExercises.stopSignalsHelp` | Una señal por línea. | Un senyal per línia. | One signal per line. |
| `customExercises.stopSignalsDefault` | Detente si notas dolor agudo o que empeora. | Atura't si notes dolor agut o que empitjora. | Stop if you feel sharp or worsening pain. |
| `customExercises.regions` | Regiones | Regions | Regions |
| `customExercises.methods` | Métodos | Mètodes | Methods |
| `customExercises.equipment` | Equipamiento | Equipament | Equipment |
| `customExercises.goals` | Objetivos | Objectius | Goals |
| `customExercises.impact` | Impacto | Impacte | Impact |
| `customExercises.complexity` | Complejidad | Complexitat | Complexity |
| `customExercises.unilateral` | Un lado a la vez | Un costat a la vegada | One side at a time |
| `customExercises.mode` | Tipo | Tipus | Type |
| `customExercises.modes.reps` | Repeticiones | Repeticions | Reps |
| `customExercises.modes.duration` | Duración | Durada | Duration |
| `customExercises.modes.breaths` | Respiraciones | Respiracions | Breaths |
| `customExercises.modes.distance` | Distancia | Distància | Distance |
| `customExercises.save` | Guardar ejercicio | Desa l'exercici | Save exercise |
| `customExercises.delete` | Borrar ejercicio | Esborra l'exercici | Delete exercise |
| `customExercises.deleteConfirm` | ¿Borrar ejercicio? | Esborrar l'exercici? | Delete exercise? |
| `customExercises.deleteWarning` | También se quitará de tus rutinas y favoritos. Las sesiones ya registradas no cambian. | També es traurà de les teves rutines i preferits. Les sessions ja registrades no canvien. | It will also be removed from your routines and favourites. Sessions already recorded will not change. |
| `customExercises.languageComplete` | Traducción completa | Traducció completa | Translation complete |
| `customExercises.languagePending` | Traducción pendiente | Traducció pendent | Translation pending |
| `customExercises.languagesProgress` | {{completed}} de {{total}} idiomas completos | {{completed}} de {{total}} idiomes complets | {{completed}} of {{total}} languages complete |
| `customExercises.required` | Obligatorio. | Obligatori. | Required. |
| `customExercises.chooseRegion` | Elige al menos una región. | Tria almenys una regió. | Choose at least one region. |
| `customExercises.chooseMethod` | Elige al menos un método. | Tria almenys un mètode. | Choose at least one method. |
| `customExercises.listRequired` | Añade al menos un elemento. | Afegeix almenys un element. | Add at least one item. |
| `customExercises.createFromBuilder` | Crear ejercicio propio | Crea un exercici propi | Create custom exercise |
| `customExercises.unavailable` | Ejercicio no disponible | Exercici no disponible | Exercise not available |
| `customExercises.notFound` | Ejercicio propio no encontrado. | Exercici propi no trobat. | Custom exercise not found. |
| `customExercises.emptyRoutine` | Esta rutina no tiene ejercicios. Edítala para poder empezar. | Aquesta rutina no té exercicis. Edita-la per poder començar. | This routine has no exercises. Edit it to start. |
| `today.yours.title` | Tus rutinas | Les teves rutines | Your routines |
| `today.yours.all` | Ver todas | Veure totes | See all |
| `today.yours.start` | Empezar | Comença | Start |
| `data.categories.customExercises` | Ejercicios propios | Exercicis propis | Custom exercises |
| `data.fields.customExercises` | Ejercicios propios | Exercicis propis | Custom exercises |

- [ ] **Step 4: Implement `LanguageTabs`**

Use HeroUI `Tabs` (`selectedKey`, `onSelectionChange`), `Tabs.ListContainer`, `Tabs.List`, `Tabs.Tab`, `Tabs.Indicator`, `Tabs.Panel`. Each tab shows a small `ES`/`CA`/`EN` badge, `t('language.<code>')` and a check/dash icon with an accessible label (`languageComplete`/`languagePending`). `hasError` colors pending statuses with `text-danger`. Add `LanguageProgress` using `ProgressBar` with the `languagesProgress` label, `bg-accent-soft`/`text-accent` tokens, and no Emotion.

- [ ] **Step 5: Run tests to verify they pass**

Run: `bun run test -- src/tests/language-tabs.test.tsx src/tests/i18n-keys.test.ts src/tests/locales.test.ts`
Expected: PASS.

- [ ] **Step 6: Run lint and typecheck**

Run: `bun run lint && bun run typecheck`
Expected: 0 errors.

- [ ] **Step 7: Commit**

```bash
git add src/components/ui/LanguageTabs.tsx src/app/i18n/locales src/tests/language-tabs.test.tsx
git commit -m "feat: add multilingual language tabs"
```

---

## Task 5: Formulario y rutas de alta/edición

**Files:**
- Create: `src/features/exercises/CustomExerciseForm.tsx`
- Create: `src/features/exercises/CustomExerciseEditorPage.tsx`
- Modify: `src/app/router/routes.tsx`
- Test: `src/tests/custom-exercise-form.test.tsx`

**Interfaces:**
- Consumes: Tasks 1–4; `NumberInput`, `Select`, `PageHeader`, `PageSkeleton`; `useExerciseCatalog`; `useRepositoriesOrNull`; `useStartSession` not used; `newId`, `nowIso`.
- Produces:
  ```ts
  export type CustomExerciseFormProps = {
    initial?: CustomExercise
    onSubmit: (draft: CustomExerciseDraft) => Promise<void> | void
    onCancel?: () => void
    submitLabel?: string
  }
  export function CustomExerciseForm(props: CustomExerciseFormProps): ReactNode
  export function CustomExerciseEditorPage(): ReactNode
  ```

- [ ] **Step 1: Write the failing test**

Create `src/tests/custom-exercise-form.test.tsx` with `fake-indexeddb/auto`, `createMemoryRouter(routes, { initialEntries: ['/exercises/new'] })` and `AppProviders`:

```ts
it('creates a custom exercise with Spanish only', async () => {
  await userEvent.type(await screen.findByLabelText('Nombre ES'), 'Mi movilidad')
  await userEvent.type(screen.getByLabelText('Resumen ES'), 'Movilidad suave')
  await userEvent.type(screen.getByLabelText('Instrucciones ES'), 'Paso uno')
  await userEvent.click(screen.getByRole('checkbox', { name: 'Rodilla' }))
  await userEvent.click(screen.getByRole('checkbox', { name: 'Estático' }))
  await userEvent.click(screen.getByRole('button', { name: 'Guardar ejercicio' }))

  const [saved] = await repositories.exercises.listCustom()
  expect(saved?.id).toMatch(/^custom-/)
  expect(saved?.name).toEqual({ es: 'Mi movilidad' })
  expect(saved?.instructions.es).toEqual(['Paso uno'])
  expect(saved?.stopSignals.es.length).toBeGreaterThan(0)
  expect(saved?.regions).toEqual(['knee'])
  expect(saved?.methods).toEqual(['static'])
  expect(saved?.slug).toBe(saved?.id)
})
```

Add an edit test: seed a custom exercise, open `/exercises/<id>/edit`, assert the Spanish name is prefilled, clear it and type a new one, submit, then assert `createdAt` unchanged and `name.es` updated.

Add a validation test: submit with only a name and assert no exercise is saved and `Obligatorio.` is visible.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test -- src/tests/custom-exercise-form.test.tsx`
Expected: FAIL because the route/component do not exist.

- [ ] **Step 3: Implement the form**

`CustomExerciseForm` keeps `selectedLocale` and a `CustomExerciseDraft`. Render, in order:

1. Warning block (`role="note"`) with `customExercises.warning`.
2. `LanguageTabs` whose `getComplete` uses `isLocaleComplete`; `hasError` when submit failed on a missing Spanish required field.
3. Per-locale panel: name input, summary textarea, instructions textarea, cues textarea, mistakes textarea, stop-signals textarea. Labels use `aria-label={`${t('customExercises.name')} ${code.toUpperCase()}`}` etc. so each locale's field has a unique accessible name. Lists are joined with `\n` and parsed by splitting lines, trimming and dropping empties. Prefill Spanish stop signals with `t('customExercises.stopSignalsDefault')` for a new exercise.
4. Classification: native checkboxes for regions, methods, equipment and goals, labelled with `enums.*`. Region/method errors render next to the group (`customExercises.chooseRegion` / `chooseMethod`).
5. Dose: mode `Select`, sets/value `NumberInput`, per-side checkbox, rest `NumberInput`, optional tempo input. Changing mode calls `prescriptionWithMode`.
6. Optional details: impact `Select`, complexity `Select` (1–5), unilateral checkbox. Empty selects set `undefined`.
7. Save button (`customExercises.save`) and optional cancel button (`builder.cancel`).

On submit: run `validateCustomExerciseDraft`; if there are issues, set `hasError`, switch to `es` when a Spanish content field is missing, show the corresponding error text, and do not call `onSubmit`. Otherwise call `onSubmit` with the draft.

`CustomExerciseEditorPage` reads `useParams<{ slug?: string }>()`; when `slug` exists it loads `repositories.exercises.getCustomById(slug)`, shows `PageSkeleton` while loading, and renders `CustomExerciseForm` with `initial`. On submit: `id = initial?.id ?? \`custom-${newId()}\``; `createdAt = initial?.createdAt ?? nowIso()`; `updatedAt = nowIso()`; `saveCustom(buildCustomExercise(draft, { id, createdAt, updatedAt }))`; `await catalog.reload()`; `navigate('/exercises')`. If a slug is given but no exercise exists, show `customExercises.notFound`.

Add routes before `exercises/:slug`: `exercises/new` and `exercises/:slug/edit`, both lazy-loaded with the existing `page()` helper.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run test -- src/tests/custom-exercise-form.test.tsx src/tests/i18n-keys.test.ts`
Expected: PASS.

- [ ] **Step 5: Run lint and typecheck**

Run: `bun run lint && bun run typecheck`
Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add src/features/exercises/CustomExerciseForm.tsx src/features/exercises/CustomExerciseEditorPage.tsx src/app/router/routes.tsx src/tests/custom-exercise-form.test.tsx
git commit -m "feat: add custom exercise editor"
```

---

## Task 6: Biblioteca, ficha y borrado

**Files:**
- Modify: `src/features/exercises/ExercisesPage.tsx`
- Modify: `src/features/exercises/ExerciseDetailPage.tsx`
- Modify: `src/components/ui/ExerciseInstructionsDialog.tsx`
- Test: `src/tests/custom-exercise-library.test.tsx`

**Interfaces:**
- Consumes: Task 3 `useExerciseCatalog`; Task 5 routes; Task 2 `deleteCustom`.
- Produces: no new exported API. `ExercisesPage` gains a `customOnly` filter; `ExerciseDetailPage` resolves custom by slug and shows edit/delete.

- [ ] **Step 1: Write the failing test**

Create `src/tests/custom-exercise-library.test.tsx`. Seed a custom exercise via `repositories.exercises.saveCustom` and a favorite + custom routine referencing it. Render `/exercises`:

```ts
expect(await screen.findByText('Mi movilidad')).toBeInTheDocument()
expect(screen.getByText('Propio')).toBeInTheDocument()
await userEvent.click(screen.getByRole('checkbox', { name: 'Solo míos' }))
expect(screen.getByText('Mi movilidad')).toBeInTheDocument()
expect(screen.queryByText('Rodilla a la pared en carga')).not.toBeInTheDocument()
```

Then click the custom name, assert the warning and `customExercises.unreviewed`, click `Borrar ejercicio`, confirm, and assert:

```ts
expect(await repositories.exercises.listCustom()).toEqual([])
expect((await repositories.routines.listCustom())[0]?.items).toEqual([])
expect(await repositories.favorites.list()).toEqual([])
```

Add a Catalan fallback test: create custom with only `es` name, switch `i18n.changeLanguage('ca')`, render `/exercises`, assert the Spanish name is visible.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test -- src/tests/custom-exercise-library.test.tsx`
Expected: FAIL because custom exercises are not listed.

- [ ] **Step 3: Implement library and detail**

`ExercisesPage`: `const { exercises: catalogExercises, custom } = useExerciseCatalog()`; keep filtering `!duplicateOf`; add `customOnly` state and a checkbox labelled `customExercises.mine`; when active filter by `custom.some(e => e.id === exercise.id)`. Include `customOnly` in `hasActiveFilter` and reset it in `clearFilters`. Add a `Link` to `/exercises/new` labelled `customExercises.new` next to the title. Show a `customExercises.own` badge on custom cards.

`ExerciseDetailPage`: resolve `catalog.exercises.find(item => item.slug === slug)`; while `catalog.loading && !exercise` show `PageSkeleton`; if not found after load show the existing not-found message. When `catalog.isCustom(id)` show: badge `customExercises.own`, note `customExercises.unreviewed` (`role="note"`), hide the evidence/resources block, and show `Link` to `/exercises/${slug}/edit` plus delete flow. Delete button uses `confirmingDelete` state; on confirm call `repositories.exercises.deleteCustom(id)`, `await catalog.reload()`, navigate `/exercises`. The confirmation block shows `customExercises.deleteWarning`.

`ExerciseInstructionsDialog`: replace `exercisesById` with `useExerciseCatalog().byId`.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run test -- src/tests/custom-exercise-library.test.tsx src/tests/recommendation-view.test.tsx src/tests/routine-detail.test.tsx`
Expected: PASS.

- [ ] **Step 5: Run lint and typecheck**

Run: `bun run lint && bun run typecheck`
Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add src/features/exercises src/components/ui/ExerciseInstructionsDialog.tsx src/tests/custom-exercise-library.test.tsx
git commit -m "feat: show custom exercises in library and detail"
```

---

## Task 7: Crear desde el constructor de rutinas

**Files:**
- Create: `src/features/exercises/CustomExerciseDialog.tsx`
- Modify: `src/features/routines/RoutineBuilderPage.tsx`
- Test: `src/tests/routine-builder-custom-exercise.test.tsx`

**Interfaces:**
- Consumes: Task 5 `CustomExerciseForm`; Task 3 catalog; `Modal`, `useOverlayState`; `buildCustomExercise`, `newId`, `nowIso`; `useRepositoriesOrNull`.
- Produces:
  ```ts
  export type CustomExerciseDialogProps = {
    isOpen: boolean
    onClose: () => void
    onCreated: (exercise: CustomExercise) => void
  }
  export function CustomExerciseDialog(props: CustomExerciseDialogProps): ReactNode
  ```

- [ ] **Step 1: Write the failing test**

Create `src/tests/routine-builder-custom-exercise.test.tsx`:

```ts
it('creates an exercise without losing the routine draft', async () => {
  // add factory exercise "Rodilla a la pared en carga" first
  await userEvent.click(screen.getByRole('button', { name: /Rodilla a la pared en carga/ }))
  await userEvent.click(screen.getByRole('button', { name: 'Crear ejercicio propio' }))
  await userEvent.type(await screen.findByLabelText('Nombre ES'), 'Mi ejercicio')
  await userEvent.type(screen.getByLabelText('Resumen ES'), 'Resumen')
  await userEvent.type(screen.getByLabelText('Instrucciones ES'), 'Paso')
  await userEvent.click(screen.getByRole('checkbox', { name: 'Rodilla' }))
  await userEvent.click(screen.getByRole('checkbox', { name: 'Estático' }))
  await userEvent.click(screen.getByRole('button', { name: 'Guardar ejercicio' }))

  expect(await screen.findByText('Mi ejercicio')).toBeInTheDocument()
  expect(screen.getByText(/Rodilla a la pared en carga/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
  const [routine] = await repositories.routines.listCustom()
  expect(routine?.items).toHaveLength(2)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test -- src/tests/routine-builder-custom-exercise.test.tsx`
Expected: FAIL because the button/dialog do not exist.

- [ ] **Step 3: Implement dialog and builder hook-up**

`CustomExerciseDialog` uses `useOverlayState({ isOpen, onOpenChange: open => { if (!open) onClose() } })`, `Modal.Backdrop`, `Modal.Container placement="bottom" scroll="inside"`, `Modal.Dialog`, header with `customExercises.newTitle`, and `CustomExerciseForm` inside `Modal.Body`. On submit build with `custom-${newId()}` and both timestamps `nowIso()`, save, `await catalog.reload()`, call `onCreated(saved)`, then `onClose()`.

`RoutineBuilderPage`: replace `exercises`/`exercisesById` imports with `useExerciseCatalog()` (`exercises`, `byId`). Add `const [creating, setCreating] = useState(false)` and a `Button` next to the search labelled `customExercises.createFromBuilder`. On created:

```ts
setItems((current) => [
  ...current,
  { kind: 'exercise', exerciseId: exercise.id, prescription: exercise.defaultPrescription },
])
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run test -- src/tests/routine-builder-custom-exercise.test.tsx src/tests/routine-builder.test.tsx`
Expected: PASS.

- [ ] **Step 5: Run lint and typecheck**

Run: `bun run lint && bun run typecheck`
Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add src/features/exercises/CustomExerciseDialog.tsx src/features/routines/RoutineBuilderPage.tsx src/tests/routine-builder-custom-exercise.test.tsx
git commit -m "feat: create custom exercises from routine builder"
```

---

## Task 8: Reproductor, detalle de rutina y Progreso

**Files:**
- Modify: `src/features/routines/RoutineDetailPage.tsx`
- Modify: `src/features/player/PlayerPage.tsx`
- Modify: `src/features/player/usePlayer.ts`
- Modify: `src/features/progress/TrendsSection.tsx`
- Modify: `src/features/progress/ProgressionSection.tsx`
- Test: `src/tests/custom-exercise-player.test.tsx`
- Test: `src/tests/progress-custom-exercise.test.tsx`

**Interfaces:**
- Consumes: Task 3 hook; Task 2 custom routines.
- Produces: no new exported API. Player, routine detail and progress resolve custom ids.

- [ ] **Step 1: Write the failing player test**

Create `src/tests/custom-exercise-player.test.tsx`. Seed a custom exercise with name `Puente propio`, instructions `Paso propio`, one region/method. Render `/player` with router state:

```ts
const plan: PlayerPlan = { sessionId: 's', items: [{ kind: 'exercise', exerciseId: custom.id, prescription: custom.defaultPrescription }] }
createMemoryRouter(routes, { initialEntries: [{ pathname: '/player', state: { plan } }] })
expect(await screen.findByText('Puente propio')).toBeInTheDocument()
expect(screen.getByText(/Paso propio/)).toBeInTheDocument()
```

Add: a plan with only a label item shows `player.noSession` and does not start; and `/routines/<customRoutineId>` lists the custom exercise name and opens its instructions dialog.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test -- src/tests/custom-exercise-player.test.tsx`
Expected: FAIL because the player uses the factory map.

- [ ] **Step 3: Write the failing progress test**

Create `src/tests/progress-custom-exercise.test.tsx`. Seed a completed session whose item uses a custom exercise with `regions: ['knee']`, `methods: ['static']`. Render `/progress`, click the `Región` tab and assert `Rodilla` is visible; assert the progression card shows the custom name. Also add a session with an id that does not exist and assert the page still renders (empty progression card, no crash).

- [ ] **Step 4: Run test to verify it fails**

Run: `bun run test -- src/tests/progress-custom-exercise.test.tsx`
Expected: FAIL because progress uses factory-only data.

- [ ] **Step 5: Implement resolution**

`RoutineDetailPage`: `const { byId } = useExerciseCatalog()`; use `byId` in `groupRoutineByPhase` and item name lookup. Disable `routines.execute` when `items.every(item => item.kind !== 'exercise')` and show `customExercises.emptyRoutine` with a link to `/routines/${routineId}/edit`.

`PlayerPage`: `const { byId } = useExerciseCatalog()`. Replace `exercisesById` for current exercise, instructions and `itemName`; fallback to `t('customExercises.unavailable')` when action item cannot resolve. In the start effect, only call `player.start(plan)` if `plan.items.some(item => item.kind === 'exercise')`; otherwise leave idle.

`usePlayer`: use `const { byId } = useExerciseCatalog()` and replace `exercisesById` in substitute/currentExercise. Regressions are empty for custom exercises, so substitution stays disabled.

`TrendsSection`: `const { exercises } = useExerciseCatalog()` and pass it to `minutesByRegion`/`minutesByMethod`.

`ProgressionSection`: `const { byId } = useExerciseCatalog()`; choose `candidates.find(candidate => byId.has(candidate.exerciseId))` instead of `candidates[0]`, and pass `byId` to `SuggestionCard` or call the hook there. If none resolves, render the existing empty card.

- [ ] **Step 6: Run tests to verify they pass**

Run: `bun run test -- src/tests/custom-exercise-player.test.tsx src/tests/progress-custom-exercise.test.tsx src/tests/player-controls.test.tsx src/tests/player-substitute.test.tsx src/tests/routine-detail.test.tsx src/tests/progress.test.tsx`
Expected: PASS.

- [ ] **Step 7: Run lint and typecheck**

Run: `bun run lint && bun run typecheck`
Expected: 0 errors.

- [ ] **Step 8: Commit**

```bash
git add src/features/routines/RoutineDetailPage.tsx src/features/player src/features/progress src/tests/custom-exercise-player.test.tsx src/tests/progress-custom-exercise.test.tsx
git commit -m "feat: resolve custom exercises in player and progress"
```

---

## Task 9: «Tus rutinas» en Hoy

**Files:**
- Create: `src/features/today/YourRoutines.tsx`
- Modify: `src/features/today/TodayPage.tsx`
- Test: `src/tests/today-yours.test.tsx`

**Interfaces:**
- Consumes: `useFavorites`, `useRepositoriesOrNull`, `useStartSession`, `routines` content, `estimateRoutineMinutes`, `localize`, Task 3 catalog not needed.
- Produces:
  ```ts
  export function YourRoutines(): ReactNode
  ```

- [ ] **Step 1: Write the failing test**

Create `src/tests/today-yours.test.tsx` following `today.test.tsx` setup (profile seeded). Add:

```ts
it('shows favorited routines and starts them', async () => {
  await repositories.favorites.add({ id: 'f1', refType: 'routine', refId: 'morning-brief', createdAt: '2026-01-01' })
  await repositories.favorites.add({ id: 'f2', refType: 'routine', refId: custom.id, createdAt: '2026-01-02' })
  await renderToday()
  expect(await screen.findByText('Tus rutinas')).toBeInTheDocument()
  expect(screen.getByText('Movilidad matinal breve')).toBeInTheDocument()
  expect(screen.getByText('Mi rutina guardada')).toBeInTheDocument()
  await userEvent.click(screen.getAllByRole('button', { name: 'Empezar' })[0]!)
  expect(router.state.location.pathname).toBe('/player')
})

it('hides the section without favorites', async () => {
  await renderToday()
  expect(screen.queryByText('Tus rutinas')).not.toBeInTheDocument()
})
```

Add an empty-routine favorite and assert it is filtered out. Add a recommendation-exclusion test: seed a custom exercise matching the profile, get a recommendation, and assert the custom name does not appear.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test -- src/tests/today-yours.test.tsx`
Expected: FAIL because the section does not exist.

- [ ] **Step 3: Implement `YourRoutines`**

Load custom routines with `repositories.routines.listCustom()` in an effect. Build entries from `favorites.filter(f => f.refType === 'routine')` sorted by `createdAt` descending: resolve template by `id` or `slug` (skip `deprecated`), else custom by id; skip when unresolved, when no items, or when no item is `kind === 'exercise'`. Slice 4. Return `null` when empty. Render a `SectionTitle` with `today.yours.title`, a `Link` to `/routines` labelled `today.yours.all`, and a list of compact cards: name link to `/routines/<id>`, `t('routines.minutes', { count: estimateRoutineMinutes(items) })`, and a `Button variant="secondary" size="sm"` labelled `today.yours.start` that calls `startSession({ templateId: id, titleKey: 'player.title', items })`.

Mount `<YourRoutines />` in `TodayPage` immediately after the three quick links and before the program card.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run test -- src/tests/today-yours.test.tsx src/tests/today.test.tsx`
Expected: PASS.

- [ ] **Step 5: Run lint and typecheck**

Run: `bun run lint && bun run typecheck`
Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add src/features/today/YourRoutines.tsx src/features/today/TodayPage.tsx src/tests/today-yours.test.tsx
git commit -m "feat: add favorite routines to today"
```

---

## Task 10: Export/import y gestión de datos

**Files:**
- Modify: `src/application/ports/export-import.ts`
- Modify: `src/application/services/export-import.ts`
- Modify: `src/infrastructure/persistence/dexie/export-import.ts`
- Modify: `src/features/data/DataPage.tsx`
- Test: `src/tests/export-import.test.ts`
- Test: `src/tests/data-custom-exercises.test.tsx`

**Interfaces:**
- Consumes: Task 2 `clearCustom`; `ExportData`, `EMPTY_DATA`, `normalizeImportBundle`.
- Produces: `ExportData.customExercises: CustomExercise[]`; `EXPORT_SCHEMA_VERSION = 3`; Data category `'customExercises'`.

- [ ] **Step 1: Write the failing test**

Update `src/tests/export-import.test.ts` `emptyData()` with `customExercises: []`, add an assertion that `normalizeImportBundle` fills `customExercises` for an old bundle, and add a round-trip test:

```ts
await repos.exercises.saveCustom(custom)
const bundle = await repos.exportImport.exportBundle()
expect(bundle.data.customExercises).toHaveLength(1)
await repos.exercises.deleteCustom(custom.id)
await repos.exportImport.importBundle(bundle)
expect(await repos.exercises.listCustom()).toHaveLength(1)
```

Create `src/tests/data-custom-exercises.test.tsx`: seed custom exercise + custom routine referencing it + favorite; render `/data`; click `Ejercicios propios`; assert custom list empty and routine items empty.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test -- src/tests/export-import.test.ts src/tests/data-custom-exercises.test.tsx`
Expected: FAIL because the field/category do not exist.

- [ ] **Step 3: Implement export/import and data category**

Add `customExercises: CustomExercise[]` to `ExportData`, `EMPTY_DATA`, `normalizeImportBundle`, `summarizeBundle` (automatic), the Dexie `collect`, `clearAll` transaction, `importBundle` transaction and `bulkPut`. Bump `EXPORT_SCHEMA_VERSION` to `3`.

In `DataPage`: add `'customExercises'` to the `Category` union and `CATEGORIES`; in `removeCategory` call `await repositories.exercises.clearCustom()`; the preview fields table uses `data.fields.*` so the existing key covers it.

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun run test -- src/tests/export-import.test.ts src/tests/data-custom-exercises.test.tsx src/tests/persistence.test.ts`
Expected: PASS.

- [ ] **Step 5: Run lint and typecheck**

Run: `bun run lint && bun run typecheck`
Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add src/application src/infrastructure/persistence/dexie/export-import.ts src/features/data/DataPage.tsx src/tests/export-import.test.ts src/tests/data-custom-exercises.test.tsx
git commit -m "feat: export and clear custom exercises"
```

---

## Task 11: Accesibilidad, documentación y cierre

**Files:**
- Modify: `src/tests/a11y.test.tsx`
- Create: `docs/adr/0038-ejercicios-propios-y-rutinas-favoritas.md`
- Modify: `AGENTS.md`
- Modify: `docs/ARCHITECTURE.md`
- Modify: `docs/superpowers/specs/2026-11-12-custom-exercises-and-home-routines-design.md` only if implementation changed a decision

**Interfaces:**
- Consumes: all previous tasks.
- Produces: documentation and green gates.

- [ ] **Step 1: Add the accessibility path**

Add `'/exercises/new'` to `PATHS` in `a11y.test.tsx`. Run:

`bun run test -- src/tests/a11y.test.tsx`

Expected: PASS with no axe violations.

- [ ] **Step 2: Write ADR 0038**

Document: custom exercises are user data in Dexie v13; merged catalog in context; never recommended; full `Exercise` model with safe defaults; multilingual with Spanish required; atomic cascade delete; favorites reused for «Tus rutinas»; custom exercises count in Progress but not in recommendations.

- [ ] **Step 3: Update architecture docs**

Add to `AGENTS.md` and `docs/ARCHITECTURE.md`: the `customExercises` table (v13), `ExerciseCatalogProvider`/`useExerciseCatalog`, routes `/exercises/new` and `/exercises/:slug/edit`, the rule that the recommendation engine receives only factory exercises, the `/data` category and the export schema v3.

- [ ] **Step 4: Run the full gates**

Run: `bun run lint`
Expected: 0 errors.

Run: `bun run typecheck`
Expected: 0 errors.

Run: `bun run test`
Expected: all suites pass.

Run: `bun run build`
Expected: build succeeds, content validation passes and the initial bundle stays under the existing limit.

- [ ] **Step 5: Commit**

```bash
git add AGENTS.md docs src/tests/a11y.test.tsx
git commit -m "docs: document custom exercises and home routines"
```

---

## Cierre

Al terminar, verifica manualmente en `bun run dev`:

1. Crear un ejercicio solo en español desde `/exercises/new`; verlo en `/exercises`, en su ficha y en el constructor.
2. Crear otro desde el modal del constructor sin perder los items ya añadidos.
3. Cambiar el idioma a catalán: el ejercicio sin traducción muestra el texto español.
4. Editar, borrar y comprobar que desaparece de la rutina y de favoritos, pero la sesión histórica sigue en Progreso.
5. Marcar dos rutinas como favoritas y verlas en Hoy; empezar una y comprobar que el reproductor resuelve ejercicios propios.
6. Exportar, borrar la categoría de ejercicios propios e importar el backup.
