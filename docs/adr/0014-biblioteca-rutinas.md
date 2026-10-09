# ADR 0014 — Biblioteca, rutinas y constructor reutilizando el reproductor

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

La biblioteca de ejercicios y las rutinas deben permitir buscar, filtrar, ver detalle,
marcar favoritos, crear/editar rutinas propias y ejecutarlas, **sin duplicar** la lógica
del reproductor ni la de duración.

## Decisión

- **Biblioteca** (`/exercises` + `/exercises/:slug`): búsqueda por nombre/alias, filtros por
  región/método/equipo y detalle con instrucciones, cues, errores, señales de parada,
  dosis por defecto, evidencia y regresiones/progresiones enlazadas.
- **Favoritos** con `FavoriteRepository`, `refType` `'exercise' | 'routine'` y el hook
  `useFavorites`.
- **Rutinas** (`/routines`): plantillas (contenido) + propias (`CustomRoutine` en Dexie). El
  detalle `/routines/:id` resuelve primero una rutina propia por id y, si no, una plantilla
  por id/slug.
- **Constructor** (`/routines/new` y `/routines/:id/edit`): nombre, añadir ejercicios con
  autocompletado, editar dosis (series/valor/unidad/por lado), reordenar y borrar;
  guarda vía `RoutineRepository.saveCustom`.
- **Duración** con `estimateRoutineMinutes` (reutiliza `estimatePrescriptionSeconds`), no
  recalculada en la UI.
- **Ejecución** centralizada en `src/features/player/startSession.ts`
  (`useStartSession` + `buildPlayerPlan`). Hoy, detalle de ejercicio y detalle de rutina
  pasan por ahí. `formatPrescription` vive en `src/lib/prescription.ts`.

## Consecuencias

- Crear, editar y ejecutar rutinas no duplica ni la máquina del reproductor ni el cálculo
  de dosis/duración.
- Añadir un tipo de favorito o de rutina requiere tocar el dominio y los repositorios, no
  las pantallas.
- El nombre de una rutina propia se guarda como `LocalizedText` con `es` (entrada del
  usuario); el resto de idiomas cae a español.
