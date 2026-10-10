# ADR 0028 — Planes de varias semanas (programas)

- **Estado:** aceptado
- **Fecha:** 2026-10-10

## Contexto

Lliure generaba **sesiones aisladas**; faltaba continuidad de varias semanas sin
sustituir la planificación principal del deporte ni prescribir rehabilitación.

## Decisión

1. **Modelo** `TrainingProgram` (contenido declarativo): bloques que **referencian
   rutinas existentes** (`routineIds`, no duplican contenido), elegibilidad
   (deporte/equipo/objetivo), reglas de progresión, descarga opcional y medidas de
   resultado (evaluaciones). Cinco programas iniciales: tobillo/sentadilla,
   overhead/escápula, cadera/rotación, mañana/noche y viaje.
2. **`ProgramEnrollment`** persistido en la tabla `programs` (esquema Dexie **v8**),
   tras el puerto `ProgramRepository`. Export/import incluye `programEnrollments`
   (el normalizador rellena `[]`).
3. **Progreso recalculado desde sesiones realizadas** (no calendario): las semanas
   incompletas **no penalizan**. `programProgress`, `programNextStep`,
   `programSessionsDone` y `suggestProgramProgression` son funciones **puras**.
4. **UI** (`/programs`, enlazada desde Rutinas): inscribirse, ver semana/foco/
   siguiente paso con su motivo, pausar, reanudar y salir. **Salir no borra rutinas
   ni historial**.
5. **Validación de contenido**: rutinas y evaluaciones referenciadas existen, las
   semanas de los bloques cuadran con `durationWeeks`, y el texto pasa el filtro de
   lenguaje (sin rehabilitación ni promesas).

## Consecuencias

- Continuidad sin reemplazar el plan del deporte; el motor de Hoy sigue generando la
  sesión diaria.
- Los cambios de dosis se explican con claves i18n (`programs.progression.*`).
- **Pendiente:** integrar el foco del programa en el motor de Hoy, evaluación
  intermedia/final, reprogramación de días y reglas de descarga configurables.
