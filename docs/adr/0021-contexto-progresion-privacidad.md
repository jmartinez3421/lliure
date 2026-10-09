# ADR 0021 — Contexto de recomendación, progresión y analítica local

- **Estado:** aceptado
- **Fecha:** 2026-10-09

## Contexto

Tras el paso a multideporte (ADR 0020) hacía falta: (1) un contexto de
recomendación explícito con readiness por región y banderas de dolor tipadas,
(2) una progresión de una sola variable con respuesta diferida, y (3) una vía de
analítica que respete la privacidad y no dependa de la red.

## Decisión

1. **Contexto (`recommendation/context.ts`)**: se normaliza el check-in a un
   `RecommendationContext`. La readiness regional (rigidez/agujetas 0–5) modula
   el scoring y dosifica la carga local. Las banderas (`safety/pain.ts`) son
   filtros duros. Se mantiene la compatibilidad con los campos heredados.
2. **Progresión (`progress/progression.ts`)**: función pura que mueve **una sola
   variable** y usa cumplimiento, RPE y respuesta a 24 h. No usa reglas rígidas
   del 10 % ni umbrales de ACWR.
3. **Perfil por deporte**: `UserSportProfile` gana prioridad, nivel, temporada,
   lado dominante y próxima sesión/competición, editables en el onboarding.
4. **Analítica local opt-in**: eventos tipados sin datos sensibles tras el puerto
   `AnalyticsSink` y un sumidero en memoria. **Desactivada por defecto**;
   consentimiento explícito en Ajustes. Nunca se envían dolor, notas ni datos
   médicos, y no hay red (offline-first).

## Consecuencias

- El motor sigue siendo puro y determinista; las nuevas entradas se testean.
- La biblioteca ofrece filtros por deporte, capacidad, acción, fase e impacto, y
  alternativas en el detalle.
- Las evaluaciones se ligan a `suggestedAssessments` por deporte.
- Pendiente: visualizar analítica agregada y ampliar filtros por objetivo.
