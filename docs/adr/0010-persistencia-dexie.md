# ADR 0010 — Persistencia con Dexie tras puertos

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

Los datos de usuario (sesiones, check-in, evaluaciones, perfil, plan, favoritos,
restricciones y ajustes) deben persistir offline. El dominio no puede conocer IndexedDB y
`localStorage` está prohibido para sesiones y evaluaciones.

## Decisión

- Puertos en `src/application/ports`: `ExerciseRepository`, `RoutineRepository`,
  `SessionRepository`, `CheckInRepository`, `AssessmentRepository`, `ProfileRepository`,
  `SettingsRepository`, `FavoriteRepository`, `RestrictionRepository` y
  `ExportImportService`.
- Implementación web/`WebView` con **Dexie** en
  `src/infrastructure/persistence/dexie`. Dexie funciona igual dentro del WebView de
  Capacitor; un adaptador SQLite puede sustituirse detrás de los mismos puertos.
- El contenido estático (ejercicios y plantillas de rutina) se sirve en memoria; **no** se
  copia a IndexedDB.
- Esquema **forward-only** `001_initial` con `SCHEMA_VERSION`. La tabla `meta` guarda
  `schemaVersion`, `appliedMigrations` y `contentVersion` (seed de contenido versionado).
- `initializePersistence(db, contentVersion)` abre la base y sella metadatos; es
  idempotente.
- Export JSON con `app`, `schemaVersion`, `contentVersion`, `exportedAt` y `data`. La
  importación es **destructiva** y admite backup previo (`createBackup`). Se rechaza un
  `schemaVersion` superior al soportado.

## Consecuencias

- Sustituir Dexie por SQLite (u otro) no toca dominio ni features.
- Añadir una tabla exige nueva versión de Dexie + migración y subir `SCHEMA_VERSION`.
- Los tests de persistencia usan `fake-indexeddb` (Dexie no corre en happy-dom sin él).
- La persistencia **aún no se monta en la app**: la Fase 4 (onboarding) conectará los
  repositorios a la UI. Por eso la shell no depende de IndexedDB.
