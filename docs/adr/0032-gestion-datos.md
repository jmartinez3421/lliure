# ADR 0032 — Gestión y portabilidad de datos

- **Estado:** aceptado
- **Fecha:** 2026-10-10

## Contexto

El servicio de export/import existía pero **sin UI**; el export omitía `reminders`, no
permitía **fusionar**, no **validaba** antes de escribir y `toAppSettings` **perdía campos**
(`weeklyGoal`, `quietHours`, etc.).

## Decisión

1. **Pantalla «Datos y privacidad»** (`/data`, enlazada desde Perfil): exportar JSON,
   exportar **CSV** (sesiones/evaluaciones), **importar con previsualización** y modo
   **reemplazar/fusionar**, **borrado por categoría**, **reset total** con confirmación
   fuerte y uso/versión de contenido.
2. **Export ampliado**: se incluye `reminders`. `activeSessions`/`activeBreathing` y `meta`
   quedan **excluidos** (estado efímero e interno) y documentados. `toAppSettings` conserva
   **todos** los campos.
3. **Validación antes de escribir** (`validateImportBundle`): app, versión, forma y tamaño
   máximo. Un archivo corrupto **no modifica** la base.
4. **Modos de import**: `replace` (destructivo, con backup opcional) y `merge`
   (`bulkPut` idempotente por id → **importar dos veces no duplica**).
5. **Reconciliación tras importar**: la pantalla recarga al terminar, de modo que los
   **recordatorios** se reprograman y la **sesión activa** se relee.

## Consecuencias

- El usuario controla sus datos (exportar, previsualizar, importar, borrar, resetear).
- **Export → borrar → importar** restaura un estado equivalente; un archivo corrupto no toca
  la base; fusionar dos veces no duplica.
- **Pendiente:** fixtures de backup por versión (v1/v2) como archivos y validación profunda
  por fila (referencias, fechas, enums).
