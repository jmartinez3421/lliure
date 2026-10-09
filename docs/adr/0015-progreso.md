# ADR 0015 — Progreso: métricas derivadas y seguimiento a 24 h

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

La pantalla de progreso muestra adherencia, volumen por zona/método, evaluaciones y
seguimiento a 24 h, con lenguaje no diagnóstico. El criterio exige que **editar o borrar**
datos recalcule correctamente.

## Decisión

- Las métricas son **funciones puras** en `src/domain/progress/metrics.ts` y se calculan en
  render a partir de los datos crudos (`SessionLog`, `AssessmentResult`). **No se persisten
  métricas derivadas**, así editar/borrar recalcula por construcción.
  - `weeklyAdherence`, `minutesByRegion`, `minutesByMethod`, `assessmentTrends`,
    `pendingFollowUps`, `postSessionAverages`.
- La UI (`src/features/progress`) solo orquesta: carga sesiones/evaluaciones,
  registra/borra evaluaciones, borra sesiones y guarda el seguimiento a 24 h en el
  `SessionLog` (`followUp24h`).
- `nowIso()` (`src/lib/time.ts`) aísla `new Date()` para no llamarlo durante el render
  (regla `react/purity` de oxlint); el "ahora" para los buckets se carga junto a los datos
  (`nowMs`) y se usa con `new Date(nowMs)` (puro).
- Lenguaje no diagnóstico: se comparan tendencias en condiciones iguales, sin umbrales
  universales alarmistas.

## Consecuencias

- Editar o borrar una evaluación o una sesión recalcula las tendencias y los agregados sin
  pasos extra (probado en `progress.test.tsx`).
- Añadir una métrica es añadir una función pura + test, no una tabla nueva.
- El seguimiento a 24 h cierra el hueco que quedó pendiente en la Fase 6.
