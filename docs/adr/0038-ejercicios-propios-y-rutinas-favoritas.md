# ADR 0038 — Ejercicios propios y «Tus rutinas» en Hoy

- **Estado:** aceptado
- **Fecha:** 2026-11-12

## Contexto

El catálogo de ejercicios era cerrado (118 ejercicios validados en build). El usuario pedía
crear ejercicios con el mismo formato editorial y usarlos en sus rutinas, además de tener a
mano en Hoy las rutinas que elige. El motor de recomendación está diseñado para contenido
validado y no debe recibir contenido sin revisar.

## Decisión

1. **Ejercicios propios = datos de usuario.** Se guardan en la tabla Dexie
   `customExercises` (esquema **v13**, migración `013_custom_exercises`) detrás de
   `ExerciseRepository`. Reutilizan el tipo `Exercise` completo con defaults seguros;
   `list()`/`getById()` siguen devolviendo **solo** el catálogo de fábrica.
2. **Catálogo combinado en contexto.** `ExerciseCatalogProvider` carga los propios y expone
   `useExerciseCatalog()` (`exercises`, `byId`, `custom`, `isCustom`, `loading`, `reload`).
   Biblioteca, ficha, constructor, detalle de rutina, reproductor y Progreso resuelven con
   ese catálogo. El hook es tolerante sin provider (fallback de fábrica).
3. **Nunca recomendados.** `generateRecommendation` y `planDay` reciben únicamente
   `exercises` de `@/content`. El formulario, la ficha y la biblioteca avisan de que son
   ejercicios propios no revisados. El test de Hoy fija que no aparecen en la recomendación.
4. **Formato editorial completo, clasificación y dosis.** Nombre, resumen, instrucciones,
   señales, errores y cuándo parar; regiones, métodos, equipamiento y objetivos; dosis con
   modo derivado a unidad. Sin evidencias, relaciones, deportes, fases, capacidades ni
   acciones: esos campos solo alimentan el recomendador o el validador.
5. **Multilingüe con español obligatorio.** Pestañas es/ca/en adaptadas de SnapQr sobre los
   tokens de Lliure. Catalán e inglés son opcionales y caen a español (`localize`).
   `LanguageProgress` muestra el estado de traducción.
6. **Borrado atómico en cascada.** `deleteCustom`/`clearCustom` quitan el ejercicio de las
   rutinas propias (actualizando `updatedAt`), borran sus favoritos y **no** tocan las
   sesiones históricas, todo en una transacción Dexie. Las rutinas que quedan vacías se
   conservan, no se pueden empezar y no aparecen en Hoy.
7. **«Tus rutinas» reutiliza favoritos.** Hoy muestra hasta cuatro favoritos de tipo rutina
   (plantillas y propias), ordenados por fecha, con enlace a la ficha y botón secundario para
   empezar. Sin favoritos resolubles, la sección no se renderiza. No hay tabla de «fijadas».
8. **Progreso cuenta los propios.** Las tendencias por región/método y la progresión resuelven
   ids propios con el catálogo combinado; un id borrado se ignora sin romper la pantalla.
9. **Portabilidad.** `ExportData.customExercises`, export **v3**, import compatible con
   backups antiguos (`normalizeImportBundle` rellena `[]`), `/data` con categoría de borrado
   y merge idempotente por id.

## Consecuencias

- El usuario gana autonomía sin contaminar el motor ni la validación de contenido.
- La resolución de ejercicios deja de ser estática: cualquier pantalla nueva que necesite
  nombres o instrucciones debe usar `useExerciseCatalog()`, no `exercisesById`.
- Las sesiones con ejercicios propios cuentan en Progreso; los borrados quedan huérfanos en
  el historial y se muestran como no disponibles, sin reescribir logs.
- Editar un ejercicio se refleja en todas las rutinas y sesiones que lo referencian por id.
- **Pendiente:** compartir/sincronizar ejercicios propios, evidencias y relaciones para
  ellos, y limpieza automática de favoritos huérfanos (hoy solo se filtran).
