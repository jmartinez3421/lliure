# ADR 0022 — Respiración guiada

- **Estado:** sustituido por ADR 0045
- **Fecha:** 2026-10-09

## Contexto

Se añade una sección de **Respiración guiada** con tres modos fijos (box
breathing, 4-7-8 y respiración de relajación) y un modo personalizable. Hay que
reutilizar el reproductor existente, persistir presets y sesiones (completas o
parciales) y mostrar una gráfica de minutos por día navegable por ventanas
temporales, sin promesas médicas.

## Decisión

1. **Dominio puro (`src/domain/breathing`)**: `types`, `patterns` (presets fijos
   con claves i18n, límites y validación), `player` (secuencias por fases) y
   `metrics` (agregación diaria y ventanas). Nada de React ni persistencia.
2. **Reutilización del reproductor**: las fases se modelan como `BreathingStep`,
   estructuralmente compatible con `PlayerStep`. La máquina pura
   `session/player.ts` (tiempos por **timestamps**) se reutiliza tal cual; solo
   se generaliza `begin(plan: { sessionId })` para no depender de `PlayerPlan`.
   La UI reutiliza `PlayerTimer`, `PlayerControls`, `useKeepAwake`, háptica y
   sonido, y añade un `BreathingOrb` suave compatible con reduced motion. La
   pantalla cambia de **tono por fase** (inhalar / mantener / exhalar) mediante
   `--breath-tone`, con transición de color CSS.
3. **Persistencia**: nuevo puerto `BreathingRepository` y adaptador Dexie con el
   esquema **v5** (`005_breathing`: `breathingPresets`, `breathingSessions`). El
   export sube a **schemaVersion 2** con arrays nuevos; `normalizeImportBundle`
   los rellena con `[]`, así que los exports v1 siguen importándose.
4. **Personalizada**: configuración de inhalar, retener, exhalar y retener vacío
   + ciclos + nombre opcional. Límites conservadores (fases 1–60 s, retenciones
   0–60 s, ciclo ≤ 120 s, ciclos 1–120) con defaults 4-2-6-0 / 10 ciclos. Los
   presets guardados se reutilizan.
5. **Analítica visual**: agregación pura (`breathingMinutesByDay`,
   `breathingSeries`, `breathingWindow`, `canGoBackInTime`) y una gráfica ligera
   `DailyBars` sin dependencias. Rangos 7/30/90/histórico con navegación hacia
   atrás y hacia delante, y *empty state* por ventana.
6. **Copy**: lenguaje prudente (“puede ayudar”, “orientada a”, “útil para”), sin
   afirmar que cura ansiedad, insomnio o dolor.

## Consecuencias

- La respiración no importa `content` ni el catálogo de ejercicios: es un dominio
  independiente con catálogo de patrones propio.
- Guardar una sesión es best-effort y nunca bloquea la salida; los ciclos
  completados se derivan de los pasos terminados.
- Las métricas **no se persisten**: se recalculan desde las sesiones crudas.
- Pendiente: recordatorios específicos de respiración y export/import de
  presets desde la UI de datos.
