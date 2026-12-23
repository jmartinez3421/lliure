# Deportes, demandas y planes (multideporte)

Documentación de la capa `src/domain/sports`. Permite ampliar el sistema sin
leer el motor de recomendación.

## Modelo

- `SportProfile` (`src/domain/sports/types.ts`): ficha dirigida por datos de un
  deporte.
  - `regionDemands`: peso 0–1 por región corporal (`BodyRegion`).
  - `movementDemands`: peso 0–1 por capacidad (`MovementCapacity`).
  - `dominantActions`: acciones dominantes (`MovementAction`).
  - `sessionTypes`: contextos de práctica (`SportSessionType`).
  - `loadSignals`: señales de carga a dosificar (`LoadSignal`).
  - `preSessionRules`: exclusiones antes de una sesión (`when: 'always' | 'imminent'`).
  - `preferredTiming`: momento por defecto de la preparación.
  - `defaultPlanIds`: planes sugeridos, **del más específico al más genérico** (deben
    existir en `content/routines`; el motor prefiere los primeros).
  - `evidenceLevel`: `high | moderate | limited | low | expert-practice | expert-consensus`.

> **Importante:** los pesos son **prioridades editoriales** propuestas a partir
> de la lógica del deporte, la evidencia disponible y consenso experto. **No**
> son probabilidades de lesión ni umbrales clínicos; se normalizan al combinar.

## Combinación multideporte

`combineSportDemands(userSports, catalog)` (`normalize.ts`) fusiona las demandas:
- Peso del deporte: prioridad (`primary`/`secondary`) modulada por frecuencia.
- Demandas compartidas se **fusionan** (suma ponderada), no se duplican.
- Salida: `DemandVector` con regiones, capacidades, acciones, tipos de sesión y
  señales de carga, normalizados.

El motor usa ese vector para elegir regiones objetivo cuando no hay una próxima
sesión, y `sportForActivity` para la próxima sesión.

## Añadir un deporte

1. Añade su `id` a `SportId` en `src/domain/shared/taxonomy.ts`.
2. Añade la entrada a `sportCatalog.sports` en `catalog.ts`.
3. Añade `sports.names.<id>` y, si hace falta, la familia a
   `src/app/i18n/locales/{es,ca,en}.ts`.
4. (Opcional) referencia planes existentes en `defaultPlanIds`.

No se toca el motor ni sus políticas.

## Demandas y enfoques por familia

| Familia | Énfasis configurable |
|---|---|
| Fuerza / CrossFit / halterofilia | Tobillo, cadera, tórax, overhead, muñeca y fuerza en rango final. |
| Running / trail | Pie-tobillo, sóleo/gemelo, cadera, control unilateral e isquios. |
| Ciclismo | Cadera/tórax, cuello y cintura escapular; sin asumir acortamientos. |
| Natación | Resistencia posterior de hombro, escápula, serrato y tórax; sin perseguir más ROM automáticamente. |
| Fútbol / fútbol sala | Tobillo, aductores, isquios, aterrizaje y cambio de dirección. |
| Baloncesto | Tobillo, equilibrio, aterrizaje, rodilla/cadera y desaceleración. |
| Voleibol | Tobillo, aterrizajes, rodilla, tronco y hombro overhead; certeza preventiva limitada. |
| Raqueta / balonmano | Pie, cadera, tórax, escápula, manguito y desaceleración. |
| Golf | Calentamiento general, movilidad dinámica y swings progresivos. |
| Combate | Tobillo, cadera, aductores, tórax, hombro y cuello; striking vs grappling. |
| Escalada | Dedos/antebrazo dosificados, escápula, hombro y cadera. |
| Senderismo | Pie-tobillo, gemelo/sóleo, cadera, equilibrio y control excéntrico. |
| Gimnasia / calistenia | Muñeca, overhead, escápula, columna y fuerza activa. |
| Esquí / snowboard | Tobillo, cadera, tronco y estabilidad multidireccional. |

## Planes

- **Universales** (`universalPlans` en `content/routines/multisport-plans.ts`):
  matinal breve, reset, pre-dormir, RAMP universal y viaje sin material. Las variantes
  de mayor duración viven en `routines/routines.ts`; algunas aún no están conectadas a
  ningún `defaultPlanIds` y aparecen en `content:report` (deuda de la Fase 4).
- **Por deporte** (`sportPlans`): preparación y recuperación por familia.
- Los calentamientos usan la estructura **RAMP** (Raise, Activate, Mobilise,
  Potentiate) con **ratios de partida configurables** de producto (no leyes
  fisiológicas); no se usan en recuperación ni antes de dormir.
- Los planes nocturnos excluyen impacto, balística y carga en rango final.

## Contexto de recomendación y readiness

`src/domain/recommendation/context.ts` normaliza el check-in en un
`RecommendationContext` con:
- `readiness.energy`/`perceivedRecovery` (1–5) y `pain`/`fatigue`/`stiffness`.
- `readiness.regional`: **rigidez y agujetas por región** (0–5), derivadas de
  `stiffnessByRegion`/`sorenessByRegion` o, si faltan, de `domsRegions`/`painRegions`.
- `painFlags`: banderas tipadas (`src/domain/safety/pain.ts`). Las banderas de
  bloqueo son un **filtro duro** que detiene la rutina.
- `moment`: `morning | pre-workout | post-workout | evening | standalone`.

El motor usa la readiness regional para priorizar regiones rígidas y **penalizar
carga intensa local** (excéntrico, rango con carga, carga en rango final) donde
hay agujetas altas.

## Progresión de una sola variable

`src/domain/progress/progression.ts` es puro y determinista. Progresa **una sola
variable** en este orden: técnica → rango activo → tiempo bajo tensión →
repeticiones/series → palanca → resistencia → velocidad → especificidad. Usa
cumplimiento (`sessionCompliance`), RPE y la **respuesta a 24 h**
(`followUp24h`) para consolidar, retroceder o subir. Incluye una
`progressionChecklist`. No implementa reglas rígidas del 10 % ni umbrales de
acute:chronic workload ratio.

## Evaluaciones sugeridas

Cada deporte declara `suggestedAssessments` (ids de protocolo). `ProgressPage`
muestra las sugeridas para los deportes del usuario y enlaza al registro. Las
evaluaciones son observacionales: no diagnostican.

## Analítica local opt-in

`domain/analytics/events.ts` define eventos **tipados sin datos sensibles**
(enteros/enums). El puerto `AnalyticsSink` se implementa con un sumidero local
en memoria (`infrastructure/analytics`, sin red). El hook `useAnalytics` solo
registra si el usuario activa el consentimiento en Ajustes (por defecto **off**).
Nunca se envían notas, dolor ni texto libre.

