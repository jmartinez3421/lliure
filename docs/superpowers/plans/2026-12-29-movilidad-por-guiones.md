# Movilidad por guiones Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que Hoy proponga una sesión de movilidad con hilo por zona y otra solo de estiramientos.

**Architecture:** Los ejercicios llevan una etiqueta `mobility`; `themes.ts` define zonas y guiones y
`compose.ts` rellena sus huecos con los candidatos que ya pasaron la seguridad. El motor sigue siendo
una función pura y devuelve `primary`, `alternatives`, `stretch` y `dose`.

**Tech Stack:** TypeScript, React 19, Vitest, three (clips 3D).

**Spec:** `docs/superpowers/specs/2026-12-29-movilidad-por-guiones-design.md`

## Global Constraints

- `src/domain` no conoce React ni el contenido; devuelve claves i18n.
- Contenido y textos en es/ca/en; `BANNED_PHRASES` prohibidas.
- Nada de `Math.random` ni `new Date()` en el motor.
- Un clip con `depth` por ejercicio; `content:validate` en verde.
- Una sola acción primaria en Hoy; táctil ≥ 44 px.
- `bun run lint`, `typecheck`, `test` y `build` en verde al cerrar.

## Review Focus

- Sin material ni pared: las dos sesiones siguen completas (≥ 3 ejercicios).
- Zona evitada por restricción: no sale en ninguna de las dos ni es protagonista.
- Dolor marcado en una zona: no es la protagonista y no lleva PNF.
- Deporte ese día: ninguna postura mantenida en la sesión principal.
- Registros antiguos o con ejercicios desconocidos o saltados: no suman minutos ni rompen.

## Task 1: Ejercicios y animaciones

**Files:** Create `src/content/exercises/stretches.ts`, `src/content/animations/stretches.ts`;
Modify `src/content/exercises/index.ts`, `src/content/animations/{index,blocks}.ts`,
`src/content/sources/sources.ts`, `src/content/routines/routines.ts`, recuentos en tests.

- [ ] 18 ejercicios con `defineExercise` y su clip; fuentes S20 (Ingram) y S21 (Warneke).
- [ ] Las rutinas que usaban los tres bloques pasan a referenciar el ejercicio.
- [ ] `bun run content:validate` sin errores y revisión visual de cada clip en `/dev/floki-3d`.

## Task 2: Etiquetas de movilidad

**Files:** Create `src/domain/exercise/mobility.ts`, `src/content/exercises/mobility.ts`; Test
`src/tests/mobility-tags.test.ts`

**Produces:** `MobilityTag = { role: MobilityRole; targets: MobilityTarget[]; posture: Posture; contractRelax?: LocalizedText }`
y `Exercise.mobility?: MobilityTag`.

- [ ] Test: todo `stretch` es `static`; ningún etiquetado tiene impacto, carga ni es duplicado; cada
      zona tiene ≥ 2 aperturas y ≥ 3 posturas sin más material que la pared.

## Task 3: Motor por guiones

**Files:** Create `src/domain/recommendation/themes.ts`, `dose.ts`; Rewrite `compose.ts`; Modify
`engine.ts`, `policy.ts`, `types.ts`, `rotation.ts`; Test `src/tests/mobility-engine.test.ts` y los
existentes del motor.

**Produces:** `ThemeId`, `weeklyDose(sessions, exercises, now, windowDays): Map<MobilityTarget, number>`,
`rankThemes(input): ThemeId[]`, `composeMobility(input)`, `composeStretch(input)`;
`Recommendation.stretch?: GeneratedRoutine`, `Recommendation.dose?: { themeId; minutes; goalMinutes }`,
`RecommendationInput.focusTheme?` y `stretchMinutes?`.

- [ ] Tests de cada línea de Review Focus y de: la zona vuelve 2–3 veces por semana, no repite dos días
      seguidos, la respiración cierra, PNF solo si toca, la dosis cuenta un lado.

## Task 4: Pantalla de Hoy

**Files:** Create `src/features/today/StretchCard.tsx`; Modify `TodayPage.tsx`, `RecommendationView.tsx`,
`RecommendationSheet.tsx`, `AdjustDrawer.tsx`, reproductor (nota de PNF), locales; Test
`src/tests/stretch-card.test.tsx`.

- [ ] Tarjeta con 5/8/12 min, acción secundaria y aviso «después de {deporte}»; título por zona y dosis.
- [ ] Comprobación en navegador a 360×780, claro y oscuro.

## Task 5: Documentación y cierre

- [ ] ADR 0053, AGENTS.md, CHANGELOG, CONTENT_GUIDE, `content:docs`; base en verde.
