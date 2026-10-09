# ADR 0020 — Aplicación multideporte: catálogo de deportes y demandas

- **Estado:** aceptado
- **Fecha:** 2026-10-09
- **Contexto:** la V1 estaba centrada en CrossFit, kickboxing, MMA y senderismo,
  con el motor de recomendación enumerando esos cuatro deportes mediante mapas
  y condicionales (`ACTIVITY_REGIONS`, `combatKinds`, `pickPrimaryGoal`).

## Decisión

1. **Catálogo deportivo dirigido por datos** en `src/domain/sports`:
   `SportProfile` describe demandas por región y capacidad, acciones dominantes,
   tipos de sesión, señales de carga, prioridades y reglas previas a la sesión.
   Añadir un deporte es añadir una entrada a `catalog.ts`.
2. **El recomendador no conoce ids concretos.** Resuelve el deporte por catálogo
   (`sportForActivity`) y deriva regiones objetivo, método y exclusiones de las
   demandas y reglas del perfil. No hay `switch` ni listas de deportes.
3. **Selección multideporte (`UserSportProfile[]`)** con prioridad, nivel,
   frecuencia, días, tipos de sesión y contexto. La combinación es una **fusión**
   ponderada (`combineSportDemands`), no una concatenación de rutinas.
4. **Los pesos son prioridades editoriales**, no probabilidades de lesión. Se
   normalizan al combinar y viven en el catálogo, separados del algoritmo.
5. **Migración idempotente** (`migrateProfileToMultisport`): conserva `sports` y
   `weeklySessions` (datos de usuario) y añade `sportProfiles` con defaults.
6. **Scoring configurable** en `src/domain/recommendation/weights.ts`, con los
   términos del enunciado (demanda de deporte, próxima sesión, necesidad,
   objetivo, fase, preferencia, novedad y equipo).

## Consecuencias

- Los cuatro deportes originales siguen funcionando y migran sin pérdida.
- La evidencia se etiqueta (`evidenceLevel`) y los textos evitan promesas.
- El motor es determinista y puro; el catálogo se inyecta y se testea aparte.
- Quedan pendientes: UI completa de edición multideporte, filtros de biblioteca
  por capacidad/deporte, analítica y E2E de migración.
