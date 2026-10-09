# ADR 0019 — Horario semanal y planificador diario de rutinas

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

El onboarding definía días de entrenamiento genéricos (`trainingDays`/`doubleDays`) y el
plan semanal fijaba rutinas **predefinidas** por `routineIds`, poco adaptadas a lo que
realmente se entrena cada día ni al historial reciente.

## Decisión

- El perfil guarda `weeklySchedule`: qué entreno se hace **cada día** (Lun–Dom; vacío =
  descanso). El paso «Semana» del onboarding es un organizador por día y de él se derivan
  `trainingDays`/`doubleDays`.
- El `WeeklyPlan` solo guarda las **actividades** de cada día; `routineIds` queda vacío.
- La planificación de rutinas es una **función pura** `planDay(...)` en
  `src/domain/planning/daily-plan.ts`: analiza la actividad del día y la **carga reciente**
  (sesiones) y reutiliza el motor de recomendación determinista (sin check-in, se asume
  semáforo verde) para componer la mejor rutina de movilidad/estiramientos. En descanso
  genera una rutina de recuperación; en día doble, una rutina por actividad.
- El plan se **calcula al vuelo** en Hoy: sin tablas nuevas ni migraciones.

## Consecuencias

- El plan del día se adapta al historial y ya no duplica rutinas fijas.
- Cambiar el horario recalcula todo; el plan semanal deja de necesitar `routineIds`.
- El motor de recomendación sigue siendo la única fuente de verdad de la generación de
  rutinas (el planificador es una capa fina encima).
