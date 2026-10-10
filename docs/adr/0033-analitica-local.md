# ADR 0033 — Analítica local y observabilidad

- **Estado:** aceptado
- **Fecha:** 2026-10-10

## Contexto

La analítica usaba **estado a nivel de módulo** (un `events[]` global y una variable
`consent` global), no se persistía, no había vista local y no era inyectable.

## Decisión

1. **`AnalyticsProvider`** (inyectable, **sin estado de módulo**): lee el consentimiento de
   los ajustes (**off por defecto**) y expone `{ consent, setConsent, track }` por contexto.
   `useAnalytics` devuelve `track` desde el contexto (no-op sin proveedor, así la app
   funciona igual sin analítica).
2. **Persistencia mínima**: tabla `analyticsEvents` (esquema Dexie **v11**, migración
   `011_analytics`) tras el puerto `AnalyticsRepository`. Solo se guardan eventos
   **saneados** y **con consentimiento**.
3. **Sumidero en memoria** (`createMemoryAnalyticsSink`) sustituye al global; sin estado
   compartido entre tests.
4. **Vista local** (`/data`): agregados (`summarizeAnalytics`) — nº de eventos, minutos
   **elegidos vs completados vs abandonados**, **sustituciones** y **utilidad media** — con
   botones de **exportar** y **borrar**.
5. **Informe de diagnóstico** (`buildDiagnosticReport`): versiones (app/esquema/contenido) y
   agregados, **sin datos personales**; exportable.
6. Los eventos de analítica **no** entran en la copia de seguridad; se exportan aparte.

## Consecuencias

- **Consentimiento off por defecto**; sin proveedor la app funciona igual (no-op).
- El usuario puede **ver, exportar y borrar** todo lo registrado.
- Sin datos sensibles: solo enteros/booleanos/enums **tipados y saneados** (se descartan
  cadenas largas).
- **Pendiente:** logging técnico local con niveles y redacción, y una vista de evolución
  temporal (eventos por día/semana).
