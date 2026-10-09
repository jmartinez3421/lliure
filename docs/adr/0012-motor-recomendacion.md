# ADR 0012 — Motor de recomendación puro y política versionada

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

El motor de recomendación debe ser determinista, explicable y seguro, sin depender de
React, del almacenamiento ni del contenido, y con umbrales centralizados.

## Decisión

- `generateRecommendation(input, catalog, policy, safetyPolicy)` es una **función pura** en
  `src/domain/recommendation/engine.ts`. El catálogo de ejercicios/rutinas se **inyecta**;
  el dominio no importa `content`.
- Umbrales en políticas versionadas: `DEFAULT_RECOMMENDATION_POLICY` (dominio) y
  `DEFAULT_SAFETY_POLICY` (semáforo). Cambiar un umbral = subir versión + actualizar tests.
- Los motivos y exclusiones se expresan como **claves i18n**, y `GeneratedRoutine` usa
  `titleKey`, no texto traducido.
- Seguridad primero: bandera roja o semáforo rojo → `status = 'stop'`, sin rutina y con
  `safetyMessageKey`.
- Exclusiones contextuales: combate inminente → sin `pnf` ni `eccentric`; montaña/DOMS de
  gemelo → sin `eccentric`; noche sin actividad → sin métodos intensos; ámbar → sin
  `eccentric` y volumen ×0.6.
- Selección determinista: puntuación por objetivo/región/timing/método y orden estable por
  `id`. La duración se valida contra `availableMinutes`.

## Consecuencias

- El motor se testea sin DB ni UI (casos tabulares en `src/tests/recommendation.test.ts`).
- La UI (`features/today`) solo orquesta: recoge el check-in, llama al motor y pinta el
  resultado; el reproductor consumirá `items` en la Fase 6.
- Añadir un método o región exige revisar `policy` y las reglas de exclusión.
