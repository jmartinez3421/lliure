# ADR 0011 — Montaje de la persistencia y tolerancia a su ausencia

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

La Fase 4 necesita persistencia desde la UI. Dexie **lanza en el constructor** si no hay
IndexedDB (por ejemplo en happy-dom o en un entorno sin IndexedDB), lo que rompería el
`ErrorBoundary` de la app. Los tests necesitan, además, inyectar repositorios aislados.

## Decisión

- `PersistenceProvider` (en `src/app/providers`) crea los repositorios y ejecuta
  `initializePersistence`; expone `{ repositories, status, error }` con estados
  `initializing | ready | error | unavailable`.
- **No instancia `LliureDatabase` si `indexedDB` no existe**; en ese caso deja
  `repositories = undefined` y `status = 'unavailable'`.
- Acepta `repositories` inyectables para tests; `AppProviders` lo propaga.
- El provider **no bloquea el render**: las features consumen con hooks tolerantes.
  - `useRepositories()` es estricto (lanza) para código que exige persistencia.
  - `useRepositoriesOrNull()` y `useProfile()` son tolerantes y degradan sin romper.
- Dexie funciona igual dentro del WebView de Capacitor.

## Consecuencias

- La app funciona aunque no haya IndexedDB (simplemente no guarda) y no cae en el
  `ErrorBoundary`.
- Los tests de UI pueden inyectar repositorios reales (con `fake-indexeddb`) o un doble.
- El onboarding guarda `UserProfile`, `WeeklyPlan` y `AppSettings` vía los repositorios.
