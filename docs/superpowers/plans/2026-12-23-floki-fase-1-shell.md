# Lliure 2.0 · Fase 1 (Dieta de UX y navegación) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Abrir la app y entrenar en un toque: 4 destinos, onboarding de 3 pasos y check-in de 4 chips.

**Architecture:** Se reorganizan rutas y pantallas sin tocar el motor de recomendación ni Dexie. El asistente largo actual no se borra: pasa a ser el editor de perfil. Los chips generan un `DailyCheckIn` normal con una función pura del dominio.

**Tech Stack:** React 19, React Router 8, HeroUI v3, i18next, Vitest + Testing Library + axe.

**Spec:** [`docs/plan_maestro_lliure_2_0_floki.md`](../../plan_maestro_lliure_2_0_floki.md), secciones 0, 1 y Fase 1.

## Global Constraints

- `src/domain` puro; devuelve claves i18n, nunca texto.
- Todo texto nuevo en `es`, `ca` y `en`. Voz de Floki: directa, sin culpa, sin `BANNED_PHRASES`.
- Sin `enum`/`namespace`; `import type`; sin hex en componentes; objetivos táctiles ≥44 px.
- Cápsula de navegación de 64 px. Rutas cargadas con `React.lazy`; bundle inicial < 500 kB.
- Sin migración Dexie en esta fase (la v14 es de la Fase 3).
- Cada tarea cierra con `bun run lint && bun run typecheck && bun run test`; la última añade `bun run content:validate && bun run build`.

## Decisiones que el plan maestro deja abiertas

| Tema | Decisión | Motivo |
| --- | --- | --- |
| Edición del perfil | El asistente de 9 pasos se conserva como `/settings/profile`, sin el paso `welcome` | Es el único editor de agenda, material, zonas sensibles y nivel |
| Aviso educativo | Casilla obligatoria dentro del paso 1 del onboarding | Se mantiene la aceptación sin añadir un cuarto paso |
| Perfil sin agenda | No se trata como día de descanso | Hoy, sin agenda, `recovery` se antepone al objetivo elegido: con `ankle-dorsiflexion` y 10 min salen respiraciones en vez de trabajo de tobillo |
| «Molestia puntual» | Abre el formulario completo; no guarda nada por sí solo | El motor necesita zona, intensidad y señales de alarma; dolor 6 detiene la sesión |
| Valores de los chips | *A tope*: energía 5, recuperación 5. *Oxidado*: rigidez 8. *Fundido*: fatiga 6, energía 2, recuperación 2 | Con *Fundido* el motor devuelve `modify`, no `stop` |
| Rutas antiguas | Redirigen; los detalles (`/routines/:id`, `/exercises/:slug`) no cambian | No se rompen enlaces ni pruebas de detalle |
| `/wellness` y `/den` | Primera versión con lo que ya existe: respiración; progreso resumido y ajustes | Meditaciones, tienda y logros llegan en las Fases 3, 6 y 7. Sin huecos «próximamente» |
| Floki | Solo voz en los textos | El dibujo llega en la Fase 4 |

## Review Focus

1. Usuario existente que edita su perfil: conserva tema, consentimiento, objetivo semanal, `id` y `onboardingCompletedAt` (hoy `finish()` sobrescribe los ajustes). → Tarea 3
2. Check-in de hoy con dolor o señales de alarma y toque en *A tope*: no se borra en silencio; se abre el formulario. → Tarea 4
3. Perfil sin deportes ni agenda: recibe una rutina de su objetivo y no ve «descanso». → Tarea 2
4. Dos toques en chips distintos el mismo día: queda un solo check-in, el último. → Tarea 4
5. Entrar por una ruta antigua o por un detalle: el destino correcto aparece activo en la cápsula. → Tarea 1

---

### Task 1: Rutas y cápsula de 4 destinos

**Files:**
- Create: `src/app/layout/nav-items.ts`, `src/features/explore/ExplorePage.tsx`, `src/features/den/DenPage.tsx`
- Modify: `src/app/router/routes.tsx`, `src/app/layout/BottomNav.tsx`, `src/components/ui/icons.tsx`, `src/app/i18n/locales/{es,ca,en}.ts`
- Modify: `RoutinesPage.tsx`, `ProgramsPage.tsx`, `ExercisesPage.tsx` (pasan a exportar `RoutinesPanel`, `ProgramsPanel`, `ExercisesPanel`, sin cabecera ni `<h1>`), `ProfilePage.tsx` (pasa a `SettingsPage`)
- Modify: todo enlace interno a `/today`, `/breathe`, `/profile`, `/routines`, `/exercises` y `/programs`
- Test: `src/tests/nav.test.tsx`, `src/tests/nav-items.test.ts`, `src/tests/shell.test.tsx`, `src/tests/explore.test.tsx`, `src/tests/a11y.test.tsx`

**Interfaces:**
- Produces: `type NavId = 'path' | 'calm' | 'explore' | 'den'`; `activeNavId(pathname: string): NavId | undefined`; `type ExploreTab = 'routines' | 'programs' | 'exercises'`, leído de `?tab=` (por defecto `routines`; un valor desconocido equivale al defecto).

Mapa de rutas:

| Ruta | Contenido |
| --- | --- |
| `/` | `TodayPage` |
| `/wellness` | `BreathingPage` |
| `/explore?tab=…` | Tres pestañas y botón `+ Crear` (rutina o ejercicio) |
| `/den` | Resumen semanal, enlaces a `/progress`, `/settings` y `/data` |
| `/settings` | Pantalla de perfil y ajustes actual |
| `/today`, `/breathe`, `/profile` | Redirigen a `/`, `/wellness`, `/settings` |
| `/routines`, `/programs`, `/exercises` | Redirigen a la pestaña correspondiente |

- [ ] **Step 1: Pruebas que fallan**

```ts
it.each([
  ['/', 'path'],
  ['/wellness', 'calm'],
  ['/explore', 'explore'],
  ['/routines/morning-brief', 'explore'],
  ['/exercises/new', 'explore'],
  ['/den', 'den'],
  ['/progress', 'den'],
  ['/settings/profile', 'den'],
  ['/data', 'den'],
])('activa el destino de %s', (path, id) => {
  expect(activeNavId(path)).toBe(id)
})
```

En `nav.test.tsx`: `LABELS = ['Senda', 'Calma', 'Explorar', 'Guarida']`; exactamente 4 enlaces; `aria-current="page"` solo en el activo. En `explore.test.tsx`: `/exercises` acaba en `/explore?tab=exercises`; cambiar de pestaña actualiza la URL; `+ Crear` ofrece `/routines/new` y `/exercises/new`.

- [ ] **Step 2:** `bunx vitest run src/tests/nav-items.test.ts src/tests/nav.test.tsx src/tests/explore.test.tsx` → FAIL
- [ ] **Step 3:** Implementar rutas, paneles y cápsula. Las pestañas siguen el patrón accesible de HeroUI v3 (`Tabs`); cada panel conserva su buscador y filtros.
- [ ] **Step 4:** Actualizar `PATHS` de `a11y.test.tsx` a `/`, `/wellness`, `/explore`, `/explore?tab=programs`, `/explore?tab=exercises`, `/exercises/new`, `/den`, `/progress`, `/settings`. Adaptar las pruebas que buscaban las etiquetas antiguas sin rebajar sus aserciones.
- [ ] **Step 5:** `bun run lint && bun run typecheck && bun run test` → PASS
- [ ] **Step 6:** Commit `feat(shell): cuatro destinos y pantalla Explorar`

### Task 2: Perfil sin agenda ni deportes

**Files:**
- Modify: `src/domain/profile/schedule.ts`, `src/features/today/TodayPage.tsx`
- Test: `src/tests/today.test.tsx`, `src/tests/schedule.test.ts` (nuevo)

**Interfaces:**
- Produces: `hasTrainingSchedule(profile: UserProfile): boolean`, cierto si algún día de `weeklySchedule` tiene una actividad distinta de `rest` o si `trainingDays` no está vacío.

- [ ] **Step 1: Pruebas que fallan.** `hasTrainingSchedule`: falso con agenda vacía o solo `rest`; cierto con `mon: ['crossfit']`; cierto con `trainingDays: ['mon']` y sin `weeklySchedule`. En `today.test.tsx`, con perfil `sports: []`, agenda vacía y `goals: ['ankle-dorsiflexion']`: la rutina incluye `bent-knee-soleus-mobilization` y no aparece el texto de `today.plan.rest`. Con agenda y día libre, el texto sigue apareciendo.
- [ ] **Step 2:** Ejecutarlas → FAIL
- [ ] **Step 3:** En `TodayPage`, anteponer `recovery` y mostrar «descanso» solo si `hasTrainingSchedule(profile)`.
- [ ] **Step 4:** Ejecutarlas → PASS
- [ ] **Step 5:** Commit `fix(today): respetar el objetivo cuando no hay agenda`

### Task 3: Onboarding de 3 pasos y editor de perfil

**Files:**
- Rename: `src/features/onboarding/OnboardingPage.tsx` → `src/features/profile/ProfileEditorPage.tsx`
- Create: `src/features/onboarding/OnboardingPage.tsx`
- Modify: `src/features/onboarding/model.ts`, `routes.tsx` (`/settings/profile`), `ProfilePage.tsx` (editar → `/settings/profile`), locales
- Test: `src/tests/onboarding.test.tsx`, `src/tests/onboarding-model.test.ts`, `src/tests/profile-editor.test.tsx` (nuevo)

**Interfaces:**
- Produces: `QUICK_STEPS = ['goal', 'minutes', 'sports'] as const`; `QUICK_GOALS: Goal[] = ['general-mobility', 'hip-rotation', 'thoracic-extension', 'shoulder-flexion', 'ankle-dorsiflexion', 'recovery']`; `QUICK_MINUTES = [5, 10, 15] as const`; `createQuickDraft(locale: SupportedLocale): OnboardingDraft` (objetivo `general-mobility`, 10 min, sin deportes); `isQuickStepValid(draft: OnboardingDraft, step: QuickStep): boolean`; `mergeProfileEdit(existing: UserProfile, draft: OnboardingDraft): UserProfile`.
- `EDITOR_STEPS` sustituye a `ONBOARDING_STEPS` y no incluye `welcome`.

- [ ] **Step 1: Pruebas del modelo que fallan.** `goal` solo es válido con `purposeAccepted`; `sports` es válido con cero deportes; `mergeProfileEdit` conserva `id` y `onboardingCompletedAt`.
- [ ] **Step 2: Pruebas de pantalla que fallan.** Onboarding: aceptar aviso, Siguiente, elegir `5`, Siguiente, Empezar sin deportes → perfil guardado con `preferredSessionMinutes: 5`, `sports: []`, y ajustes con `weeklyGoal: { kind: 'sessions', target: 3 }`; termina en `/`. Editor: con ajustes `theme: 'light'`, `analyticsConsent: true` y `weeklyGoal.target: 5`, guardar cambia el perfil y deja los tres intactos. Abrir `/onboarding` con perfil existente redirige a `/settings/profile`.
- [ ] **Step 3:** Ejecutarlas → FAIL
- [ ] **Step 4:** Implementar. Los deportes son chips con `aria-pressed` y buscador. El editor permite guardar sin deportes ni agenda, para que un perfil rápido se pueda editar; se conserva el evento `onboarding_completed` solo en el onboarding.
- [ ] **Step 5:** Mover las aserciones del asistente largo a `profile-editor.test.tsx`; añadir `/onboarding` y `/settings/profile` a `a11y.test.tsx`. Ejecutar todo → PASS
- [ ] **Step 6:** Commit `feat(onboarding): tres pasos y editor de perfil aparte`

### Task 4: Check-in de 4 chips

**Files:**
- Create: `src/domain/session/quick-checkin.ts`, `src/features/today/QuickCheckIn.tsx`
- Modify: `src/features/today/CheckInButton.tsx` (se convierte en `CheckInSheet`, controlada con `isOpen`/`onOpenChange`), `TodayPage.tsx`, locales
- Test: `src/tests/quick-checkin.test.ts`, `src/tests/today-quick-checkin.test.tsx`; adaptar `today-checkin-button.test.tsx`

**Interfaces:**
- Consumes: `baselineCheckIn(input)` de `src/domain/session/checkin.ts`.
- Produces: `type QuickMood = 'great' | 'rusty' | 'drained'`; `quickCheckIn(mood: QuickMood, base: DailyCheckIn): DailyCheckIn`; `moodOf(checkIn: DailyCheckIn): QuickMood | undefined`; `needsDetailedReview(checkIn: DailyCheckIn | undefined): boolean`, cierto con `pain > 0`, `painRegions` o `redFlags`.

- [ ] **Step 1: Pruebas del dominio que fallan**

```ts
expect(quickCheckIn('great', base)).toMatchObject({ energy: 5, recovery: 5, stiffness: 0, fatigue: 0 })
expect(quickCheckIn('rusty', base)).toMatchObject({ stiffness: 8, fatigue: 0 })
expect(quickCheckIn('drained', base)).toMatchObject({ fatigue: 6, energy: 2, recovery: 2 })
expect(moodOf(quickCheckIn('rusty', base))).toBe('rusty')
```

Con el motor real: `rusty` y `great` dan `ready`; `drained` da `modify` y conserva una rutina principal.

- [ ] **Step 2: Pruebas de pantalla que fallan.** *Oxidado* guarda y marca `aria-pressed`; *Oxidado* y luego *Fundido* dejan un solo registro; *Molestia puntual* abre el formulario completo y no guarda nada si se cierra; con `pain: 4` ya registrado, *A tope* abre el formulario y el registro no cambia; sin tocar chips, **Empezar** funciona.
- [ ] **Step 3:** Ejecutarlas → FAIL
- [ ] **Step 4:** Implementar. Los chips van encima de la recomendación y reutilizan el `id` del check-in de hoy. El detalle del día queda accesible desde un enlace secundario.
- [ ] **Step 5:** Ejecutar todo → PASS
- [ ] **Step 6:** Commit `feat(today): check-in de un toque`

### Task 5: ADR, documentación y cierre

**Files:**
- Create: `docs/adr/0040-lliure-2-simplified-shell.md`
- Modify: `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/BRAND.md`, locales

- [ ] **Step 1:** Redactar el ADR con el mapa de rutas y la tabla de decisiones de este plan. Marca como sustituida la navegación de 5 destinos del ADR 0039.
- [ ] **Step 2:** Actualizar navegación, onboarding y check-in en los tres documentos; borrar las claves i18n que hayan quedado sin uso.
- [ ] **Step 3:** `bun run lint && bun run typecheck && bun run content:validate && bun run test && bun run build` → todo en verde y chunk inicial < 500 kB.
- [ ] **Step 4:** Recorrer la app en el navegador a 390 px, en claro y oscuro: onboarding → Senda → chip → Empezar; pestañas de Explorar; Guarida → ajustes → editar perfil.
- [ ] **Step 5:** `graphify update .` y commit `docs: ADR 0040 y navegación de Lliure 2.0`
