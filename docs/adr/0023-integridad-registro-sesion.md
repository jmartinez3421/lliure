# ADR 0023 — Integridad del registro de sesión

- **Estado:** aceptado
- **Fecha:** 2026-10-10

## Contexto

El reproductor marcaba **todos** los items como completados al terminar
(`usePlayer.buildLog` asignaba `completedSets = sets` y `skipped = false` a todo),
aunque el usuario saltara pasos o completara solo parte de las series. Esto
contaminaba la adherencia, la progresión sugerida y la carga reciente del motor de
recomendación.

## Decisión

1. **La máquina de estados registra la ejecución real.** `session/player.ts` acumula
   `StepRecord[]` (índice de paso → `completed` | `skipped` + tiempo transcurrido).
   - `advance` marca el paso como **completado** (auto-avance o «siguiente»).
   - `skip` marca el paso como **saltado**.
   - `complete` («terminar antes») registra el paso actual como saltado y cierra.
   - `previous` descarta el registro del paso que se rehace.
2. **El log se deriva de la ejecución, no del plan.** `buildSessionLog`
   (`session/log.ts`, función pura) produce `CompletedSessionItem` con `status`
   (`completed` | `partial` | `skipped` | `substituted`), `completedSets`,
   `completedSides`, `completedSeconds` y, si aplica, `originalExerciseId` y
   `skippedReason`.
3. **Compatibilidad total.** Los campos nuevos de `CompletedSessionItem` y
   `SessionLog.completionConfidence` son **opcionales**: los logs anteriores siguen
   siendo legibles sin falsificar precisión.
4. **Migración Dexie v6** (`006_session_integrity`): marca los logs existentes como
   `completionConfidence: 'legacy-assumed'` sin reescribir su contenido.
5. **Métricas y carga reciente honestas.** `sessionMinutes`, `minutesByRegion`,
   `minutesByMethod` y `collectRecentLoad` usan el **volumen realmente completado**;
   un item saltado no aporta minutos ni carga.
6. **Motivo de salto contextual.** El `skippedReason` solo se pide al saltar un
   ejercicio (no en descansos), evitando preguntar tras cada ejercicio.
7. **Idempotencia.** El guardado del log al completar se hace una sola vez por
   sesión (`savedSessionRef`), también bajo `StrictMode`.

## Consecuencias

- El historial muestra la ejecución real (badge «Parcial x/y» en Progreso).
- El motor no interpreta un salto como adherencia perfecta.
- El snapshot de sesión activa (`PersistedPlayer`) incluye `records`,
  `substitutions` y `startedAt` (todos opcionales).
- `EXPORT_SCHEMA_VERSION` se mantiene en **2**: el cambio es aditivo y opcional, de
  modo que un export nuevo sigue siendo importable por una versión anterior.
- **Pendiente:** valoración ultrarrápida por ejercicio (`perceivedEffort`,
  `discomfort`) queda modelada pero sin UI; se abordará con progressive profiling.
