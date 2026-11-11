# ADR 0036 — Modelo de rutina v2

- **Fecha:** 2026-11-11
- **Estado:** aceptado
- **Contexto:** las 40 rutinas eran listas planas de ejercicios. No declaraban objetivo,
  nivel ni fase, la UI no podía agrupar calentamiento/principal/vuelta a la calma y una
  rutina no podía retirarse sin romper ids antiguos.

## Decisión

- `RoutineTemplate` gana `goal?`, `level?`, `deprecated?` y `replacedBy?`.
- `RoutineExerciseItem` y `RoutineLabelItem` ganan `phase?: SessionPhase`.
- `items` sigue siendo una lista plana: la UI agrupa por fases consecutivas con
  `groupRoutineByPhase`; no se crea una estructura anidada de bloques.
- Si falta `phase` en un ejercicio, se usa su primera fase; si falta en un label, se
  usa un fallback por tipo de rutina.
- Si falta `goal`/`level`, se infieren con `routineGoalFor`/`routineLevelFor`.
- `deprecated`+`replacedBy` permiten ocultar una rutina sin borrar ids; el validador
  comprueba que el sustituto exista y que no haya ciclos.

## Consecuencias

- El contenido existente valida sin migración de datos.
- La UI puede mostrar estructura y objetivo sin duplicar reglas.
- Las rutinas nuevas pueden declarar los campos de forma explícita; las antiguas se
  curarán en la Fase 4.
- Si en el futuro se necesitan bloques con rondas o repeticiones por bloque, se añadirá
  una estructura explícita y se migrará el contenido; no se simula con labels.
