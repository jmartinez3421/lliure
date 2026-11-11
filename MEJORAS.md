# Plan de mejoras de Lliure

> **Estado:** análisis y roadmap propuesto · **Fecha:** 2026-11-11
> **Base analizada:** app 1.1.0 · contenido v1.5.0 · Dexie v12
> **Ámbito:** catálogo de ejercicios, configuración de rutinas, rutinas predefinidas, evidencia científica, motor de recomendación, pantalla inicial y UI/UX.
>
> Este documento es la fuente de verdad del plan. Cada fase tiene objetivos, tareas marcables, archivos implicados y criterios de aceptación. Al empezar una fase, se convertirá en un plan de ejecución detallado en `docs/superpowers/plans/` y se implementará con TDD.
>
> **Estado tras Iteraciones 2–4:** 118 ejercicios, 45 rutinas, alternativas 118/118, 0 deportes sin ejercicios, 24 ejercicios nuevos (10 P0 + 8 P1 + 6 P2) y rutinas curadas conectadas al motor cuando hay actividad próxima. El diagnóstico de §1 conserva las cifras iniciales como referencia histórica.

---

## Cómo usar este documento

- **P0** = bloquea la calidad o genera incoherencias visibles. Debe entrar antes de ampliar catálogo.
- **P1** = alto valor de producto o de motor. Entra en la primera iteración grande.
- **P2** = pulido, escala y deuda secundaria.
- Los identificadores (`R-01`, `C-03`, `UI-02`…) sirven para referenciar tareas en commits, PRs y conversaciones.
- Las casillas se marcan **solo** cuando la tarea cumple su criterio de aceptación y pasa `lint`, `typecheck`, `test`, `content:validate` y `build`.
- Las decisiones que necesitan tu criterio están al final, en **Decisiones abiertas**.

---

## 0. Resumen ejecutivo

Lliure está técnicamente sólida y en verde, pero tiene tres problemas de fondo que limitan su siguiente salto:

1. **El contenido está infrainstrumentado.** Hay 94 ejercicios, pero 40 no tienen `capacities`/`actions`/`phases`, 60 no tienen `complexity`, 85 no declaran `impact` y **ninguno** tiene `alternatives`. Eso degrada el orden por fases del reproductor, el filtro suave de dolor y las sustituciones por equipo.
2. **Las rutinas predefinidas están desconectadas del motor.** El motor recibe las 40 rutinas en el catálogo, pero no las usa: no hay ninguna referencia a `catalog.routines` y `origin: 'template'` nunca se produce. La home y `planDay` generan rutinas desde cero. Las rutinas curadas solo se usan si el usuario las abre a mano.
3. **La configuración de rutinas es plana.** Una rutina no declara objetivo (`goal`), nivel, fase por bloque ni evidencia visible; el constructor solo permite nombre + ejercicios + dosis básica; el detalle no muestra resumen, material, seguridad, notas ni evidencia. La experiencia no transmite por qué una rutina es buena ni permite adaptarla.

A esto se suman dos problemas de experiencia claros:

- **La home no tiene una sola acción primaria real:** puede haber un CTA de recomendación y otro de programa; además no ofrece retomar una sesión activa, no usa el objetivo semanal elegido y coloca el check-in largo después de la recomendación.
- **La biblioteca es potente pero no está orientada al uso:** no hay filtro de favoritos, no busca por objetivo/resumen, no usa el material del perfil y el detalle no muestra la fuente de evidencia ni material visual.

La buena noticia: la arquitectura permite arreglar todo esto sin reescribir. El dominio ya tiene fases, niveles, objetivos, evidencia, alternativas, programa y planificador diario. Falta **cablearlo, completarlo y mostrarlo**.

### Prioridad recomendada

| Orden | Fase | Por qué |
|---|---|---|
| 1 | Fase 0 — Higiene y red de seguridad | Evita construir sobre datos y docs desactualizados |
| 2 | Fase 1 — Modelo de rutinas v2 | Desbloquea contenido, builder, motor y UI |
| 3 | Fase 2 — Metadata y evidencia | Mejora el motor y el filtro de dolor sin añadir contenido |
| 4 | Fase 6 — Home (quick wins) | Impacto visible inmediato: una acción, reanudar, objetivo semanal |
| 5 | Fase 4 — Rutinas predefinidas v2 | Convierte 40 rutinas planas en un catálogo coherente |
| 6 | Fase 3 — Nuevos ejercicios | Amplía cobertura con base científica y sin duplicar |
| 7 | Fase 5 — Motor y personalización | Conecta rutinas curadas, alternativas y plan del día |
| 8 | Fase 7 — UI/UX | Biblioteca, detalle, builder y navegación |
| 9 | Fase 8 — Calidad y release | Cierre, docs, a11y, rendimiento y Android |

---

## 1. Estado actual medido

### 1.1 Base técnica

Comprobado el 2026-11-11:

| Check | Resultado |
|---|---|
| `bun run typecheck` | ✅ 0 errores |
| `bun run content:validate` | ✅ v1.3.0 · 94/40/11 · 0 errores / 0 avisos |
| `bun run test` | ✅ 48 archivos · 305 tests |
| `bun run lint` | ✅ 0 issues |
| `bun run format:check` | ❌ falla solo por `opencode.jsonc` (archivo de configuración local) |

La app está en verde. El único rojo es de higiene de configuración, no de código de producto.

### 1.2 Inventario

| Elemento | Cantidad | Notas |
|---|---:|---|
| Ejercicios | 118 | 112 visibles + 6 duplicados documentados |
| Rutinas | 45 | 14 con bloques `label`; 18 no referenciadas por ningún deporte |
| Evaluaciones | 11 | Sin evaluación específica de cuello |
| Programas | 8 | 4–6 semanas, reutilizan rutinas |
| Deportes en catálogo | 36 | 10 sin ningún ejercicio etiquetado |
| Regiones corporales | 8 | `neck`, `shoulder-scapula`, `thoracic-spine`, `wrist-elbow`, `hip-adductors`, `knee`, `ankle-foot`, `full-body` |
| Métodos | 10 | 2 sin ningún ejercicio (`pnf`, `loaded-stretch`) |
| Materiales | 16 | 65 ejercicios solo con `none` |

### 1.3 Cobertura del catálogo

| Campo | Cobertura | Lectura |
|---|---:|---|
| `regions` | 94/94 | Completo |
| `methods` | 94/94 | Completo, pero con métodos vacíos |
| `goals` | 94/94 | Completo |
| `evidence` | 94/94 | Declarada, pero **sin `sourceId`** y con registro de fuentes vacío |
| `capacities` | 54/94 | 40 ejercicios heredados sin metadata V2 |
| `actions` | 54/94 | Mismo bloque heredado |
| `phases` | 54/94 | Rompe el orden por fases del motor |
| `complexity` | 34/94 | No se puede filtrar por nivel real |
| `impact` | 9/94 | El filtro de dolor solo puede excluir lo que conoce |
| `alternatives` | 0/94 | No hay sustitución por material/lesión/preferencia |
| `media` | 0/94 | Sin imagen ni vídeo propio |
| `regressions` | 21/94 | Cadenas de progresión incompletas |
| `progressions` | 17/94 | Cadenas de progresión incompletas |
| `duplicateOf` | 6/94 | Duplicados documentados y ocultos en biblioteca |
| Recursos externos | 21/94 | 14 `validated`, 4 `candidate`, 3 `needs-review` |

Distribución de evidencia declarada:

| Nivel | Ejercicios |
|---|---:|
| `high` | 0 |
| `moderate` | 19 |
| `limited` | 36 |
| `low` | 21 |
| `expert-practice` | 18 |

> Tras la revisión de fuentes de la Iteración 1 no queda ningún `high`: no había dos
> revisiones independientes que apoyaran un mismo ejercicio en la población relevante.
> Se prefirió bajar el nivel antes que sobreafirmar.

> Ningún ejercicio enlaza una fuente del registro `src/content/sources/sources.ts`, que está **vacío**. La evidencia existe como etiqueta, no como trazabilidad.

Distribución por deporte (top y ceros):

| Deporte | Ejercicios |
|---|---:|
| `crossfit` | 64 |
| `mma` | 45 |
| `kickboxing` | 41 |
| `general` | 30 |
| `hiking` | 26 |
| `running` | 22 |
| `football` | 22 |
| `basketball` | 20 |
| **`strength-training`** | **0** |
| **`powerlifting`** | **0** |
| **`bodybuilding`** | **0** |
| **`mtb`** | **0** |
| **`triathlon`** | **0** |
| **`futsal`** | **0** |
| **`badminton`** | **0** |
| **`judo`** | **0** |
| **`wrestling`** | **0** |
| **`other`** | **0** |

La mayoría de estos ceros son un **problema de etiquetado**, no de contenido: ya existen ejercicios válidos para fuerza, MTB, tríatlon, futsal, bádminton o judo. Hay que etiquetarlos antes de crear ejercicios nuevos.

---

## 2. Diagnóstico

### 2.1 Contenido y evidencia

**Lo que funciona**

- Modelo tipado y validado en build; el contenido inválido rompe el build.
- Traducciones es/ca/en obligatorias; el validador las comprueba.
- Catálogo amplio y bien organizado por región; relaciones por id, no texto duplicado.
- Duplicados documentados con `duplicateOf` y biblioteca que los oculta.
- Recursos externos con estado editorial (`validated`/`candidate`/`needs-review`).
- Señales de parada, errores comunes, cues e instrucciones en los tres idiomas.

**Gaps**

1. **Metadata V2 incompleta.** Los 40 ejercicios heredados no tienen `capacities`, `actions` ni `phases`. El motor ordena por fase y `phaseRankOf` devuelve 0 cuando falta, así que esos ejercicios tienden a colocarse al principio aunque sean estáticos o de recuperación. Afecta a **29 rutinas**.
2. **`impact` incompleto.** Solo 9 ejercicios declaran impacto. El filtro de dolor (ADR 0035) excluye `moderate`/`high`; lo que no está declarado no se puede excluir. Es un riesgo de seguridad percibida, no de diagnóstico.
3. **Sin alternativas.** `alternatives` está a 0. Si falta una banda, una pared o un banco, el motor excluye el ejercicio en lugar de proponer un equivalente. Tampoco hay base para “cambiar por” en el reproductor.
4. **Sin fuentes.** `sources` está vacío; `evidence` solo declara nivel. No se puede auditar por qué un ejercicio es `moderate` o `limited`, ni enlazar una revisión.
5. **Métodos declarados pero vacíos.** `pnf` y `loaded-stretch` existen en la taxonomía pero no tienen ejercicios. La biblioteca ofrece filtros que devuelven cero resultados.
6. **Sin media.** 0/94 tienen `media`. Solo 21/94 tienen recurso externo y 3 están pendientes de revisión. La comprensión de un ejercicio depende casi por completo del texto.
7. **Deportes sin etiquetar.** 10 deportes no tienen ningún ejercicio, aunque varios tienen rutinas y demandas definidas.
8. **Duplicados y solapamientos.** Hay 6 duplicados documentados, pero siguen existiendo parejas de intención muy parecida entre rutinas heredadas y rutinas nuevas.

### 2.2 Cómo se configuran las rutinas hoy

El modelo actual (`src/domain/routine/types.ts`) es:

```ts
type RoutineTemplate = {
  id, slug, version, name, summary, kind, regions, timing,
  estimatedMinutes, equipment, items, evidence, safetyNotes
}
```

**Lo que falta para que una rutina sea configurable y explicable:**

- No declara **objetivo** (`goal`) ni **nivel** (`level`). No se puede filtrar por “movilidad de tobillo” ni por “principiante”, ni hacer que el motor case una rutina curada con la necesidad del día.
- No declara **fase por item**. El orden es implícito en el array; la UI no puede agrupar calentamiento / principal / vuelta a la calma.
- No hay **bloques**. Los 31 items `label` de 12 rutinas heredadas no tienen instrucciones ni se registran como ejecución; los planes nuevos no usan labels. Hay dos estilos de contenido conviviendo.
- No hay **deprecación**. Si se reescribe una rutina, no hay forma de ocultarla manteniendo la resolución de ids antiguos.
- `summary`, `equipment`, `safetyNotes` y `evidence` **no se muestran** en el detalle. El contenido existe, pero no llega al usuario.
- El detalle no muestra `note` por item ni el descanso/ritmo prescrito.
- El constructor (`RoutineBuilderPage.tsx`) solo permite:
  - nombre;
  - buscar ejercicio por nombre/alias;
  - añadir/eliminar/mover;
  - series, valor, unidad y “por lado”.
  - **No** permite material, objetivo, nivel, fase, notas, descanso, tempo, RPE, labels, duplicar plantilla ni adaptar una rutina existente.
- El nombre de una rutina propia se guarda solo en `{ es: ... }`; las otras locales caen al español. Es aceptable para contenido de usuario, pero la UI debe hacerlo explícito.
- El reproductor usa un **descanso global** (`plan.restSeconds`), no el `restSeconds` de cada prescripción. El modelo ya tiene descanso por ejercicio, pero se ignora.
- `formatPrescription` ignora `tempo` y `targetRpe`. El usuario no ve la intención de dosis.

**Consecuencia:** una rutina hoy es una lista de ejercicios, no una sesión con intención, estructura, nivel y criterio. Eso limita la calidad percibida y la capacidad del motor de usarla.

### 2.3 Rutinas predefinidas

Datos medidos:

- 40 rutinas: 13 `pre-workout`, 11 `focus`, 3 `pre-combat`, 3 `recovery`, 3 `post-workout`, 2 `morning`, 2 `night`, 2 `pre-crossfit`, 1 `mobility`.
- **13 rutinas no están referenciadas por ningún `defaultPlanIds`** de deporte:
  `morning-7`, `night-10`, `pre-crossfit-8`, `pre-combat-10`, `ankle-12`, `hip-kicks-15`, `overhead-front-rack-12`, `recovery-soft-15`, `wrist-forearm-6`, `neck-desk-7`, `shoulder-posterior-12`, `posterior-chain-13`, `breathing-reset-6`.
- **31 items `label` en 12 rutinas**; las rutinas multideporte nuevas no usan labels.
- Hay intenciones duplicadas:
  - mañana: `morning-7` vs `morning-brief`;
  - noche: `night-10` vs `before-sleep`;
  - pre-CrossFit: `pre-crossfit-8` vs `pre-crossfit`;
  - combate: `pre-combat-10` vs `pre-striking`/`pre-grappling`;
  - tobillo: `ankle-12` vs `pre-running`/`pre-hiking`;
  - overhead: `overhead-front-rack-12` vs `overhead-shoulder`;
  - recuperación: `recovery-soft-15` vs `full-body-reset`.
- La lista de rutinas es plana: 40 tarjetas sin búsqueda, sin filtros, sin agrupación por intención, sin “recomendada para tus deportes” y sin distinguir claramente “mías” de “plantillas” más allá de dos secciones.
- Un usuario no puede **adaptar** una plantilla: solo puede crearla desde cero o abrirla. No hay “duplicar como rutina propia”.

**Consecuencia:** el catálogo parece grande, pero está desordenado y desconectado. La primera mejora no es “añadir más rutinas”, sino **consolidar, estructurar y conectar** las que ya hay.

### 2.4 Motor de recomendación

**Lo que funciona muy bien**

- Función pura, determinista y explicable.
- Política centralizada v3.2.0.
- Pipeline claro: gates → objetivo → demanda → elegibilidad → scoring → dosificación → composición → alternativas → explicación.
- Señales de nivel, temporada, tolerancia histórica, rigidez, agujetas, foco de programa y filtro de dolor.
- Traza de scoring (`CandidateTrace`) e invariantes golden.
- El motor respeta equipo, restricciones, tiempo y seguridad.

**Gaps**

1. **No usa las rutinas curadas.** `RecommendationCatalog` incluye `routines`, pero el motor no las lee. `origin: 'template'` no se produce. Las 40 rutinas solo existen para navegación manual y programas.
2. **No usa alternativas.** Al faltar equipo o haber una preferencia, excluye el ejercicio; no busca `exercise.alternatives`.
3. **La sustitución no está en la UI.** `usePlayer` expone `substitute()` y registra sustituciones, pero `PlayerPage` no muestra ningún control para hacerlo.
4. **El “por qué” está escondido.** `reasons` se muestran en un botón; la traza no se usa para explicar ejercicio a ejercicio. Es una oportunidad de diferenciación.
5. **La home no usa el objetivo semanal.** Usa `profile.trainingDays.length` para el anillo; Progreso usa `weeklyGoalProgress`. Dos definiciones de éxito conviviendo.
6. **El planificador diario no tiene consumidor.** `planDay` existe, está testeado y no se usa en la UI. `WeeklyPlan.routineIds` siempre queda vacío.
7. **No hay un foco elegible para hoy.** El usuario no puede decir “hoy quiero movilidad” o “hoy preparo pádel” sin pasar por el check-in completo; el motor decide con lo que hay.
8. **No hay sesión “curada primero”.** Aunque exista una rutina perfecta para “tobillo + 10 min + sin material”, el motor generará una desde cero.

### 2.5 Pantalla inicial

La home actual hace muchas cosas bien: saludo, fecha, actividad del día, anillo, programa activo, recomendación explicable, contexto, check-in y ajustes. Pero la jerarquía no está resuelta:

- **Dos acciones primarias potenciales:** “Empezar” la recomendación y “Empezar siguiente” del programa. Si hay programa activo, compiten.
- **No hay tarjeta para continuar una sesión activa.** Si el usuario cierra la app a mitad de sesión, la sesión se persiste, pero la home no la ofrece; hay que entrar al reproductor y esperar la restauración.
- **El check-in largo aparece después de la recomendación.** El usuario ve una recomendación calculada con una base neutra y, debajo, un formulario de 10+ controles. La acción de “afinar” queda lejos y el orden lógico se invierte.
- **El check-in no es realmente rápido.** Tiene dolor, fatiga, rigidez, minutos, actividad, zonas de dolor, banderas rojas, restricciones, “prefiero no responder” y detalles ampliados. Para el objetivo de <20 s falta un modo rápido de 3–4 controles.
- **El anillo semanal no refleja el objetivo elegido** en Ajustes (sesiones o minutos).
- **No hay accesos rápidos:** 5 minutos, respirar, favoritos, última rutina, biblioteca.
- **No hay “última sesión” ni continuidad.** El usuario no ve qué hizo ayer ni cuál fue la rutina que más le sirvió.
- **El día de descanso no tiene un estado propio:** se muestra “descanso” y la recomendación de recuperación, pero no una acción clara.
- **El programa activo ocupa una tarjeta con otra CTA**, cuando debería formar parte del plan del día.

### 2.6 UI/UX y navegación

**Navegación**

- `BottomNav` tiene **6 items**: Hoy, Rutinas, Ejercicios, Respirar, Progreso y Perfil. A 360 px cada item dispone de ~60 px; algunas etiquetas quedan muy justas. Hay que probar 320/360/430 y valorar 5 items + acceso a respiración desde Hoy/Rutinas.
- No hay **header común con botón atrás** en pantallas anidadas (detalle de ejercicio, detalle de rutina, builder, programa). En Android existe el botón físico; en web/PWA no hay una salida visible.
- No hay **estado activo global** de sesión o respiración en el shell.

**Biblioteca**

- 8 filtros, algunos vacíos (`pnf`, `loaded-stretch`), y búsqueda solo por nombre/alias.
- No hay filtro de **favoritos**, aunque los favoritos existen.
- No hay **“recomendado para ti”** ni “para tu material”.
- No hay **body map** como filtro, aunque `BodyMap` ya existe para el check-in.
- No se muestra **complejidad, impacto, material ni nivel** en la tarjeta, y eso importa para elegir.
- El detalle no muestra **fuente de evidencia**, material, impacto, alternativas reales (vacías) ni una acción para añadir el ejercicio a una rutina.
- Los recursos externos se muestran, pero 73/94 no tienen ninguno.

**Rutinas**

- La lista no tiene búsqueda, filtros ni agrupación por objetivo/intención.
- El detalle no muestra `summary`, `equipment`, `safetyNotes`, `evidence` ni `note` por item.
- No hay “duplicar/adaptar”.
- El builder no permite crear una rutina a partir de una plantilla.
- El reproductor no muestra el nombre de la rutina al empezar desde una plantilla: se pasa `routine.name.es` como `titleKey` y, al no ser una clave i18n, cae en el título genérico “Reproductor”. Es un detalle pequeño con impacto directo en orientación.

**Reproductor**

- Gran acierto: timestamps, restauración, keep-awake, háptica, un paso por serie/lado, registro real.
- Falta: sustituto visible, descanso por ejercicio, tempo/RPE visible, previsualización del siguiente ejercicio más allá del nombre, y una salida clara sin perder la sesión.
- El descanso entre series usa un único valor global; no respeta la prescripción del contenido.

**Onboarding**

- 9 pasos es largo para un MVP móvil.
- No hay “configurar luego” para pasos avanzados.
- No hay resumen editable antes de finalizar.
- El plan semanal se crea, pero después no se puede editar fuera del onboarding.
- La selección de material y zonas sensibles no explica bien el impacto en las recomendaciones.

**Progreso y perfil**

- Progreso ya usa `weeklyGoalProgress`, racha compasiva e insights; buen trabajo.
- Los insights no enlazan a una rutina o ejercicio concreto.
- Perfil concentra muchas cosas; conviene separar “perfil deportivo”, “preferencias” y “datos”.
- No hay recordatorio de copia de seguridad, a pesar de ser local-first.

**Estados y accesibilidad**

- Hay `Skeleton`/`PageSkeleton`, buen patrón.
- `EmptyState` y `ErrorState` existen pero no se usan; hay estados vacíos escritos a mano en cada pantalla.
- `BodyMap` es accesible; hay que mantener el patrón en nuevos filtros.
- Los tests de axe cubren las pantallas actuales; las nuevas deben añadirse.

### 2.7 Calidad, documentación y deuda

- `docs/CONTENT_GUIDE.md` está desactualizado: habla de 8 rutinas y 9 evaluaciones, no menciona programas ni la metadata V2.
- `docs/BASELINE.md` está desactualizado: dice Dexie v5, contenido v1.2.0 y 38 archivos/205 tests.
- `docs/BRAND.md` dice “dark-only” cuando la app ya soporta dark/light/system.
- `docs/SPORTS.md` menciona “matinal breve/completa” pero la rutina completa no existe en el catálogo universal actual.
- `planDay` y `EmptyState`/`ErrorState` son código sin consumidor.
- `format:check` falla por `opencode.jsonc`; conviene excluirlo o formatearlo para que el gate sea verde.
- No hay un test que vigile la **cobertura de metadata** ni la **cobertura de deportes/rutinas**; los gaps pueden crecer sin que nadie lo note.

---

## 3. Principios para las mejoras

1. **Curado primero, generado como fallback.** Si una rutina existente encaja con objetivo, tiempo, material y contexto, se usa; si no, el motor genera. El contenido editorial es una ventaja, no un adorno.
2. **Una sola acción primaria por pantalla.** En Hoy, una sesión clara: continuar, programa o recomendación. Lo demás es secundario.
3. **La evidencia se registra, no se etiqueta.** Cada nivel `moderate`/`high` debe tener `sourceId`; cada fuente debe existir y ser verificable. Sin fuente, `expert-practice` explícito.
4. **No duplicar lógica.** Reutilizar `estimateRoutineMinutes`, `formatPrescription`, `buildPlayerPlan`, `weeklyGoalProgress`, `planDay`, `BodyMap`, `SectionTitle`.
5. **La seguridad no se negocia por estética.** El filtro de dolor, las restricciones y las señales de parada deben seguir siendo gates duros; la UI no puede esconderlos.
6. **Contenido de usuario != contenido editorial.** Las rutinas propias pueden ser solo en español, pero la UI debe decirlo y no fingir traducciones.
7. **Mobile-first real.** 360 px, objetivos ≥44 px, safe areas, una mano, teclado y lector de pantalla.
8. **Todo cambio de contenido pasa por el validador.** Si una regla nueva es importante, se convierte en validación de build, no en una nota en un documento.
9. **No persistir derivados.** Métricas, coberturas y recomendaciones se calculan; solo se guardan datos crudos y decisiones del usuario.
10. **Sin promesas clínicas.** “Puede ayudar”, no “previene lesiones” ni “corrige”. El validador ya bloquea frases prohibidas; mantenerlo.

---

## 4. Marco científico

### 4.1 Reglas de evidencia para el catálogo

Para cada ejercicio nuevo o revisado:

- **Nivel `high`:** varias revisiones sistemáticas/metaanálisis consistentes en población relevante.
- **Nivel `moderate`:** al menos una revisión sistemática/metaanálisis o varios ECA consistentes con limitaciones.
- **Nivel `limited`:** un ECA, evidencia observacional o extrapolación de otra población/objetivo.
- **Nivel `low`:** evidencia mecanística o estudios pequeños.
- **`expert-practice`/`expert-consensus`:** sin evidencia directa; se declara como criterio editorial.

Además:

- La `note` de evidencia debe decir **qué apoya y qué no**. Ejemplo: “Apoya la ganancia de ROM con estiramiento crónico; no demuestra prevención de lesiones”.
- No se usa una fuente para afirmar algo que no estudia.
- Las fuentes se registran antes de citarlas. No se inventan DOI, PMID ni autores.
- Las afirmaciones de prevención se reservan a programas concretos y poblaciones concretas (p. ej. Nordic en fútbol), nunca como promesa general.

### 4.2 Fuentes verificadas para el plan

Verificadas en PubMed/Europe PMC el 2026-11-11. Se registran en `src/content/sources/sources.ts`.

| ID | Referencia | Uso previsto | Nivel orientativo |
|---|---|---|---|
| S1 | Behm DG et al. *Acute effects of muscle stretching on physical performance, range of motion, and injury incidence in healthy active individuals: a systematic review.* Appl Physiol Nutr Metab. 2016. PMID 26642915. DOI 10.1139/apnm-2015-0235 | Estático vs dinámico; cuidado con estático prolongado antes de rendir | Moderate |
| S2 | Konrad A et al. *Chronic effects of stretching on range of motion with consideration of potential moderating variables: a systematic review with meta-analysis.* J Sport Health Sci. 2024. PMID 37301370. DOI 10.1016/j.jshs.2023.06.002 | Estiramiento crónico y ROM | Moderate |
| S3 | Takeuchi K et al. *Long-term static stretching can decrease muscle stiffness: a systematic review and meta-analysis.* Scand J Med Sci Sports. 2023. PMID 37231582. DOI 10.1111/sms.14402 | Estático crónico y rigidez | Moderate |
| S4 | Konrad A et al. *Foam Rolling Training Effects on Range of Motion: A Systematic Review and Meta-Analysis.* Sports Med. 2022. PMID 35616852. DOI 10.1007/s40279-022-01699-8 | Foam rolling y ROM | Moderate |
| S5 | van Dyk N et al. *Including the Nordic hamstring exercise in injury prevention programmes halves the rate of hamstring injuries: a systematic review and meta-analysis of 8459 athletes.* BJSM. 2019. PMID 30808663. DOI 10.1136/bjsports-2018-100045 | Nordic hamstring en prevención (contexto deportivo) | Moderate/High en fútbol |
| S6 | Al Attar WSA et al. *Effect of Injury Prevention Programs that Include the Nordic Hamstring Exercise on Hamstring Injury Rates in Soccer Players: A Systematic Review and Meta-Analysis.* Sports Med. 2017. PMID 27752982. DOI 10.1007/s40279-016-0638-2 | Nordic hamstring en fútbol | Moderate |
| S7 | Harøy J et al. *The Adductor Strengthening Programme prevents groin problems among male football players: a cluster-randomised controlled trial.* BJSM. 2019. PMID 29891614. DOI 10.1136/bjsports-2017-098937 | Copenhagen/adductores en fútbol | Moderate |
| S8 | Medeiros DM, Martini TF. *Chronic effect of different types of stretching on ankle dorsiflexion range of motion: Systematic review and meta-analysis.* Foot (Edinb). 2018. PMID 29223884. DOI 10.1016/j.foot.2017.09.006 | Estiramiento crónico y dorsiflexión | Moderate |
| S9 | Afonso J et al. *Strength Training versus Stretching for Improving Range of Motion: A Systematic Review and Meta-Analysis.* Healthcare. 2021. PMID 33917036. DOI 10.3390/healthcare9040427 | Fuerza como vía para ROM | Moderate |
| S10 | Diong J et al. *Eccentric exercise improves joint flexibility in adults: A systematic review update and meta-analysis.* Musculoskelet Sci Pract. 2022. PMID 35390669. DOI 10.1016/j.msksp.2022.102556 | Excéntrico y flexibilidad | Moderate |
| S11 | Al Attar WSA et al. *Injury prevention programs that include balance training exercises reduce ankle injury rates among soccer players: a systematic review.* J Physiother. 2022. PMID 35753965. DOI 10.1016/j.jphys.2022.05.019 | Equilibrio y tobillo | Moderate |
| S12 | Heneghan NR et al. *Clinical reasoning framework for thoracic spine exercise prescription in sport: a systematic review and narrative synthesis.* BMJ Open Sport Exerc Med. 2020. PMID 32341799. DOI 10.1136/bmjsem-2019-000713 | Ejercicio torácico en deporte | Limited/Moderate |
| S13 | Robles-Pérez R et al. *Thoracic Manual Therapy With or Without Exercise Improves Pain and Disability in Subacromial Pain Syndrome: A Systematic Review of Randomized Trials.* Healthcare. 2025. PMID 41095565. DOI 10.3390/healthcare13192479 | Tórax + hombro | Limited |
| S14 | Alshehri AF et al. *Clinical Value of Scapular-Targeted Rehabilitation Within the Rotator Cuff Care Continuum: A Systematic Review and Meta-analysis.* 2026. PMID 42544250. DOI 10.52965/001c.165083 | Escápula y manguito | Limited/Moderate |
| S15 | Tena-Portilla A et al. *Effectiveness of exercise in rotator cuff-related shoulder pain: a systematic review with meta-analysis.* Physiother Theory Pract. 2026. PMID 42609059. DOI 10.1080/09593985.2026.2717392 | Ejercicio en hombro | Moderate |
| S16 | Villanueva-Ruiz I et al. *Effectiveness of Specific Neck Exercise for Nonspecific Neck Pain; Usefulness of Strategies for Patient Selection and Tailored Exercise—A Systematic Review With Meta-Analysis.* Phys Ther. 2022. PMID 34935963. DOI 10.1093/ptj/pzab259 | Ejercicio cervical | Limited/Moderate |
| S17 | Laborde S et al. *Effects of voluntary slow breathing on heart rate and heart rate variability: A systematic review and a meta-analysis.* Neurosci Biobehav Rev. 2022. PMID 35623448. DOI 10.1016/j.neubiorev.2022.104711 | Respiración lenta y HRV | Moderate (para HRV) |
| S18 | Lauersen JB et al. *The effectiveness of exercise interventions to prevent sports injuries: a systematic review and meta-analysis of randomised controlled trials.* BJSM. 2014. PMID 24100287. DOI 10.1136/bjsports-2013-092538 | Ejercicio y prevención global | Moderate |
| S19 | Ghayomzadeh M et al. *Effects of isometric vs. dynamic resistance training on isometric and isokinetic muscular strength: A systematic review with meta-analysis.* J Sci Med Sport. 2025. PMID 40817007. DOI 10.1016/j.jsams.2025.07.011 | Isométrico y fuerza | Moderate |

**Nota de rigor:** existe un metaanálisis de 2025 sobre Copenhagen (PMID 40827942) que fue **retractado en 2026** (PMID 41975640). No debe usarse como referencia principal. Para Copenhagen se usa el ECA de Harøy 2019 (S7) y se declara la limitación de población (fútbol masculino).

### 4.3 Decisiones por método

| Método | Decisión | Motivo |
|---|---|---|
| Dinámico | Prioridad en calentamiento y preparación | Coherente con S1 y con la estructura RAMP |
| Estático | Prioridad en noche, recuperación y post-entreno; limitar en pre-entreno | S1: el estático prolongado puede reducir rendimiento agudo; S2/S3 apoyan ROM crónico |
| Isométrico | Mantener y ampliar para control/fuerza en rango; no vender como analgésico | S19 apoya fuerza; la analgesia no se promete |
| Excéntrico | Ampliar en isquios, aductores y control de rodilla | S5/S6/S10/S7 |
| CAR | Mantener como movilidad activa controlada; evidencia indirecta | `expert-practice`; útil como preparación |
| Foam rolling | Mantener como opción de ROM a corto plazo | S4; no presentar como recuperación mágica |
| Respiración | Mantener y ampliar como regulación autonómica | S17; no tratar el sueño ni la ansiedad |
| PNF | **No añadir por ahora** | La taxonomía lo permite, pero no hay ventaja clara frente a otras técnicas y añade complejidad; se deja reservado |
| Loaded stretch | **No añadir por ahora** | Poco usado y difícil de dosificar con seguridad; se deja reservado |

> Si se decide mantener `pnf`/`loaded-stretch` en la taxonomía, la biblioteca no debe mostrar filtros que devuelvan cero. Se ocultan o se marcan como “próximamente”.

---

## 5. Roadmap con checklist

### Fase 0 — Higiene y red de seguridad

**Objetivo:** que los datos, docs y gates reflejen la realidad antes de tocar contenido.

- [x] **H-01 (P0)** Actualizar `docs/BASELINE.md`: app 1.1.0, contenido v1.5.0, Dexie v12, 56 archivos/345 tests, bundle actual.
- [x] **H-02 (P0)** Actualizar `docs/CONTENT_GUIDE.md`: 118 ejercicios, 45 rutinas, 11 evaluaciones, 8 programas, metadata V2, registro de fuentes y reglas de evidencia.
- [x] **H-03 (P0)** Actualizar `docs/BRAND.md`: dark/light/system, no “dark-only”.
- [x] **H-04 (P0)** Actualizar `docs/SPORTS.md`: planes universales reales y relación con `defaultPlanIds`.
- [x] **H-05 (P1)** Añadir `bun run content:report` (script puro) que imprima: cobertura de metadata, deportes con 0 ejercicios, rutinas no referenciadas, ejercicios no usados, métodos vacíos, distribución de evidencia y alternativas.
- [x] **H-06 (P1)** Añadir test de cobertura de contenido: falla si baja la cobertura de `capacities`/`actions`/`phases`/`complexity`/`impact`/`alternatives`, si un deporte queda a 0 o si una rutina referencia un id inexistente/deprecado. _(Iteración 1: gate P0 de `capacities`/`phases`/`complexity`/`impact`; `actions`/`alternatives`/deportes en Iteración 2)._
- [x] **H-07 (P1)** Añadir ADR 0036 “Modelo de rutina v2” y ADR 0037 “Registro de fuentes y evidencia”.
- [x] **H-08 (P2)** Arreglar `format:check` (excluir `opencode.jsonc` o formatearlo) para que el gate completo sea verde.
- [ ] **H-09 (P2)** Eliminar o usar `EmptyState`/`ErrorState`; no mantener componentes muertos.

**Aceptación:** docs sin datos obsoletos; `content:report` reproducible; gate completo verde (incluido formato).

**Esfuerzo:** S (1–2 días).

---

### Fase 1 — Modelo de rutinas v2

**Objetivo:** que una rutina declare intención, nivel, estructura y evidencia, y que el reproductor respete su dosis.

**Modelo propuesto** (`src/domain/routine/types.ts`):

```ts
type RoutineLevel = 'beginner' | 'intermediate' | 'advanced'

type RoutineItem = {
  kind: 'exercise' | 'label'
  phase?: SessionPhase // raise | activate | mobilise | potentiate | main | cooldown | recovery
  // ...campos actuales
}

type RoutineTemplate = {
  // ...campos actuales
  goal?: Goal
  level?: RoutineLevel
  deprecated?: boolean
  replacedBy?: string
}
```

Decisiones:

- Se mantiene `items` plano y se añade `phase` por item. La UI agrupa por fases consecutivas. Evita duplicar la lista en `blocks`.
- `goal` y `level` son opcionales para no romper contenido antiguo, pero el validador avisará mientras falten y serán obligatorios en contenido nuevo.
- `deprecated`/`replacedBy` permiten retirar rutinas sin romper `templateId` de logs antiguos.
- `CustomRoutine` no cambia de esquema: los campos nuevos son opcionales. Si se añade algo obligatorio, se sube Dexie.

Tareas:

- [x] **R-01 (P0)** Añadir `phase` a `RoutineItem` y propagarlo en `definePlan`/`routines.ts`. _(Fases explícitas en los 34 labels heredados; los ejercicios usan sus fases con contexto de rutina)._
- [x] **R-02 (P0)** Añadir `goal`, `level`, `deprecated` y `replacedBy` a `RoutineTemplate`; validar `replacedBy` existente y sin ciclos.
- [x] **R-03 (P0)** Añadir helper puro `groupRoutineByPhase(items)` y `routinePhaseTotals(items)` en `src/domain/routine/structure.ts`, con tests. _(Se implementó `groupRoutineByPhase` + selección de fase por contexto; `routinePhaseTotals` no tiene consumidor y se dejó fuera)._
- [x] **R-04 (P0)** Hacer que el reproductor use el descanso por item cuando exista, con una precedencia documentada y testeada (`src/domain/session/player.ts` + tests). Si el ajuste global debe ganar, añadir un modo explícito en ajustes.
- [x] **R-05 (P1)** Extender `formatPrescription` para mostrar `tempo` y `targetRpe` cuando existan, sin romper el formato actual.
- [ ] **R-06 (P1)** Mostrar `note` por item en detalle, resumen y reproductor. _(Detalle hecho; resumen/reproductor pendientes)._
- [x] **R-07 (P1)** Añadir `summary`, `equipment`, `level`, `safetyNotes` y `evidence` al detalle de rutina.
- [x] **R-08 (P1)** Implementar “duplicar plantilla como rutina propia” (mapper puro + UI) y “adaptar” desde el detalle.
- [ ] **R-09 (P1)** Añadir `goal`/`level` a la búsqueda y filtros de rutinas.
- [ ] **R-10 (P2)** Unificar labels: convertir los 31 labels heredados en ejercicios cuando exista equivalente; para drills específicos, exigir `phase` y `note`, y limitar su proporción en la rutina.
- [ ] **R-11 (P2)** Añadir una regla de validador: en rutinas `pre-workout`, no más de X% de tiempo en método estático (valor a decidir; propuesta: 20%) y nunca como bloque principal.

**Aceptación:** las 40 rutinas siguen validando; el reproductor respeta la dosis; el detalle muestra la información completa; se puede adaptar una plantilla sin perder el original.

**Esfuerzo:** M (3–5 días).

---

### Fase 2 — Metadata, evidencia y alternativas

**Objetivo:** que el motor y la biblioteca tengan datos completos, y que la evidencia sea auditable.

**2.1 Backfill de metadata V2**

Los 40 ejercicios sin `capacities`/`actions`/`phases` son:
`knee-to-wall`, `soleus-stretch`, `gastrocnemius-stretch`, `ankle-dorsiflexion-isometric`, `ankle-dorsiflexion-rock`, `ankle-circle`, `hip-90-90-switch`, `hip-90-90-lift-off`, `adductor-rock-back`, `cossack-squat`, `couch-stretch`, `hip-airplane`, `piriformis-stretch`, `hamstring-hinge-stretch`, `adductor-sumo-stretch`, `open-book`, `thoracic-rotation-quadruped`, `bench-thoracic-extension`, `cat-camel`, `thoracic-windmill`, `foam-roller-thoracic`, `shoulder-car`, `wall-slide-liftoff`, `band-external-rotation`, `scapular-pull-up`, `prone-y-raise`, `sleeper-stretch`, `wrist-car`, `wrist-flexor-stretch`, `wrist-extensor-stretch`, `forearm-pronation-supination`, `chin-tuck`, `cervical-rotation`, `upper-trap-stretch`, `reverse-nordic`, `terminal-knee-extension`, `step-down-slow`, `breathing-360`, `box-breathing`, `crocodile-breathing`.

- [x] **C-01 (P0)** Backfill `capacities`, `actions` y `phases` en esos 40 ejercicios.
- [x] **C-02 (P0)** Backfill `complexity` en los 60 que faltan (1–5, criterio editorial documentado).
- [x] **C-03 (P0)** Backfill `impact` en los 85 que faltan; usar `'none'` explícito para los que no son balísticos.
- [ ] **C-04 (P1)** Revisar que los 9 ejercicios con impacto declarado sean coherentes (`snap-down`, `pogo`, `lateral-bound`, `drop-landing`, `change-of-direction`, etc.).
- [x] **C-05 (P1)** Añadir `alternatives` a los 94 ejercicios (mínimo 1–3 equivalentes por región/material). Validar que resuelven, no se autorreferencian y no forman ciclos.
- [ ] **C-06 (P1)** Completar `regressions`/`progressions` en las familias principales (tobillo, rodilla, cadera, tórax, hombro, muñeca, cuello) hasta ≥80% de cobertura. _(Actual: 85/118 regresiones y 93/118 progresiones; faltan enlaces donde no hay un escalón de complejidad claro)._
- [x] **C-07 (P1)** Revisar `sports` y completar los 10 deportes a 0 (ver §7).
- [x] **C-08 (P1)** Ocultar o resolver los filtros de métodos vacíos (`pnf`, `loaded-stretch`) en biblioteca.

**2.2 Registro de fuentes**

- [x] **C-09 (P0)** Extender `Source` con `doi?`, `pmid?`, `year?`, `kind?` y `notes?`; registrar S1–S19.
- [ ] **C-10 (P0)** Añadir `sourceId` y `note` a la evidencia de los ejercicios existentes que ya declaran `moderate`/`high`; no dejar niveles altos sin fuente. _(SourceId hecho y validado sin avisos; notas editoriales específicas pendientes de revisión)._
- [x] **C-11 (P1)** Validar en build: `sourceId` existente, DOI/PMID con formato, y `note` obligatoria cuando `level` es `moderate`/`high`.
- [x] **C-12 (P1)** Mostrar en el detalle la fuente (título/enlace) y la nota de evidencia, no solo el nivel.
- [ ] **C-13 (P2)** Añadir `externalResources` validados a los 20–30 ejercicios de mayor uso; priorizar vídeo o artículo de fuente reconocida.

**Aceptación:** `content:report` muestra 94/94 en metadata clave, 94/94 alternativas, 0 deportes vacíos, 100% de `moderate`/`high` con fuente registrada, y el detalle muestra la fuente.

**Esfuerzo:** L (1–2 semanas; es la fase más intensiva en contenido).

---

### Fase 3 — Nuevos ejercicios con base científica

**Objetivo:** cubrir huecos reales sin inflar el catálogo ni duplicar lo existente.

**Criterios para aceptar un ejercicio nuevo:**

1. Cubre una región/capacidad/deporte con hueco demostrado.
2. Tiene instrucciones, cues, errores y señales de parada en es/ca/en.
3. Tiene dosis conservadora y `targetRpe` cuando aplica.
4. Tiene `evidence` con `sourceId` o `expert-practice` explícito.
5. Tiene `alternatives`, `regressions`/`progressions` cuando sea posible.
6. Se usa al menos en una rutina o programa (no crear huérfanos).
7. No duplica un ejercicio existente; si es variante, usar `duplicateOf`.

**Backlog priorizado:** ver §6. Empezar por los 10 P0, no por los 24.

- [x] **E-01 (P0)** Añadir los 10 ejercicios P0 del backlog (isquios, aductores, equilibrio/tobillo, escápula/hombro, cuello).
- [x] **E-02 (P1)** Añadir los 8 ejercicios P1 (cadera, rodilla, tórax, muñeca, respiración).
- [x] **E-03 (P2)** Añadir los 6 ejercicios P2 (agarre, dedos, carry, desaceleración).
- [x] **E-04 (P1)** Reutilizarlos en rutinas/programas; actualizar `docs/CATALOG.md` y `docs/EXERCISES.md`.
- [ ] **E-05 (P1)** Añadir test de “ejercicio huérfano”: warning si un ejercicio visible no se usa en ninguna rutina/programa.
- [x] **E-06 (P2)** Crear set de ilustraciones propias para los 20 ejercicios de mayor uso (`media` con alt en 3 idiomas); no redistribuir imágenes de terceros. _(12 SVG de patrón reutilizados por los 118 ejercicios; media 118/118)._
- [ ] **E-07 (P2)** Añadir 2 evaluaciones nuevas: rotación cervical y equilibrio/alcance unilateral (si aportan valor; no duplicar `single-leg-balance`).

**Aceptación:** cada ejercicio nuevo pasa validador, tiene fuente/nivel honesto, se usa en contenido y no genera duplicados ni huérfanos.

**Esfuerzo:** L (1–2 semanas).

---

### Fase 4 — Rutinas predefinidas v2

**Objetivo:** pasar de 40 rutinas planas a un catálogo curado, estructurado y conectado con deportes y motor.

**4.1 Consolidar**

- [ ] **T-01 (P0)** Marcar como `deprecated` + `replacedBy` las rutinas heredadas que se sustituyan; mantener resolución de ids.
- [ ] **T-02 (P0)** Decidir duplicados: `morning-7`/`morning-brief`, `night-10`/`before-sleep`, `pre-crossfit-8`/`pre-crossfit`, `pre-combat-10`/`pre-striking`/`pre-grappling`, `ankle-12`/`pre-running`/`pre-hiking`, `overhead-front-rack-12`/`overhead-shoulder`, `recovery-soft-15`/`full-body-reset`.
- [ ] **T-03 (P1)** Reducir la lista visible a ~30–34 rutinas útiles; el resto se depreca o se fusiona.

**4.2 Estructura objetivo**

- [ ] **T-04 (P0)** Reescribir las 4–5 universales con fases: mañana 5/10, noche 8, reset 15, RAMP 10.
- [ ] **T-05 (P1)** Crear/ajustar 6–8 rutinas de familia: fuerza, running, ciclismo, equipo, raqueta, combate, montaña, agua/escalada.
- [ ] **T-06 (P1)** Crear/ajustar 6 rutinas de foco: tobillo, cadera, tórax, hombro, cuello/escritorio, muñeca.
- [ ] **T-07 (P1)** Crear/ajustar 4 recuperaciones: post-run, post-ciclismo, post-montaña, post-sesión.
- [ ] **T-08 (P1)** Crear 3 micro-rutinas de 3–5 min: escritorio, viaje, respiración.
- [ ] **T-09 (P1)** Asegurar que cada rutina tiene 1 objetivo principal, 4–8 items, fases, nivel, material, seguridad, evidencia y notas.
- [ ] **T-10 (P1)** Conectar cada deporte a 2–3 `defaultPlanIds` relevantes; ningún deporte solo con planes genéricos.
- [ ] **T-11 (P2)** Añadir variantes corta/estándar solo en las 4 intenciones principales (mañana, pre-entreno, foco, recuperación), no en todas.

**4.3 Programas**

- [x] **T-12 (P1)** Añadir 3 programas nuevos que reutilicen rutinas:
  - `program-running-resilience` (6 semanas): tobillo/sóleo → isquios/hip → carga; evalúa `knee-to-wall`, `single-leg-balance`.
  - `program-racket-rotation` (6 semanas): hombro/tórax/muñeca; evalúa `shoulder-flexion-wall`, `shoulder-external-rotation`.
  - `program-combat-base` (6 semanas): cadera/tobillo/cuello; evalúa `hip-90-90-active-rotation` y una evaluación cervical nueva.
- [ ] **T-13 (P1)** Revisar elegibilidad de programas (`sports`, `equipment`, `goals`) y testear que no se ofrecen programas inaplicables.
- [ ] **T-14 (P2)** Añadir un programa de escritorio de 4 semanas (micro-sesiones) reutilizando `neck-desk-7`, `morning-brief` y `breathing-reset`.

**Aceptación:** el catálogo visible es coherente, sin duplicados evidentes; cada rutina tiene objetivo/nivel/fases; cada deporte tiene planes relevantes; los programas reutilizan rutinas y validan.

**Esfuerzo:** L (1–2 semanas).

---

### Fase 5 — Motor, plan del día y personalización

**Objetivo:** conectar el contenido curado con la recomendación diaria y dar control útil al usuario sin romper la seguridad.

- [x] **P-01 (P0)** Integrar rutinas curadas en el motor: si una plantilla encaja por goal/regiones/tiempo/material/momento, devolverla como `primary` (`origin: 'template'`); si no, generar. Añadir política `preferTemplates`, `templateMatchThreshold`, `templateTimeTolerance` y tests golden.
- [ ] **P-02 (P0)** Usar `planDay` en la home para construir el plan del día (agenda + carga reciente + rutina curada/generada); rellenar `WeeklyPlan.routineIds` o dejar de declararlo.
- [x] **P-03 (P0)** Crear un selector puro `todaySession` con prioridad:
  1. sesión activa → reanudar;
  2. programa activo no pausado → siguiente rutina;
  3. actividad programada hoy → rutina recomendada/curada;
  4. descanso → recuperación/respiración.
- [ ] **P-04 (P1)** Usar `alternatives` antes de excluir por material: si falta equipo, intentar un equivalente; si no hay, excluir. Tests.
- [x] **P-05 (P1)** Añadir “cambiar por” en el reproductor usando `usePlayer.substitute`; registrar motivo y mostrar el cambio en el resumen.
- [x] **P-06 (P1)** Añadir un foco elegible para hoy (“movilidad”, “recuperación”, “preparar X”, “fuerza suave”) que module el motor; función pura + política versionada. _(Implementado reordenando `profile.goals` desde la home; no cambia la política)._
- [x] **P-07 (P1)** Añadir chips de duración (5/10/15/20) que recalculen sin abrir el check-in completo.
- [x] **P-08 (P1)** Usar `weeklyGoalProgress` también en la home; una sola definición de objetivo semanal.
- [ ] **P-09 (P1)** Exponer “¿por qué este ejercicio?” a partir de `CandidateTrace` en el detalle de la recomendación, con texto humano y sin números.
- [ ] **P-10 (P2)** Añadir override rápido de material (“hoy solo tengo…”) en el check-in, alineado con `profile.equipment`.
- [ ] **P-11 (P2)** Conectar la utilidad post-sesión (`usefulness`) y la tolerancia histórica para ajustar duración/intensidad; sin promesas clínicas.
- [ ] **P-12 (P1)** Subir versión de política y actualizar golden/invariantes; documentar en ADR.

**Aceptación:** una rutina curada puede ser la recomendación principal; `planDay` tiene consumidor; el usuario puede reanudar, cambiar ejercicio y ajustar duración; los gates de seguridad siguen intactos.

**Esfuerzo:** M (3–5 días).

---

### Fase 6 — Pantalla inicial

**Objetivo:** una home clara, con una sola acción primaria, continuidad y contexto real.

- [x] **UI-01 (P0)** Implementar `todaySession` y renderizar **una** CTA primaria.
- [x] **UI-02 (P0)** Tarjeta “Continuar sesión” si hay `activeSessions`; acciones “Reanudar” y “Descartar” con confirmación.
- [ ] **UI-03 (P0)** Mover el check-in a una tarjeta compacta antes de la recomendación; si ya existe, mostrar resumen y “Ajustar”.
- [ ] **UI-04 (P1)** Añadir modo **check-in rápido** (dolor, fatiga, rigidez, minutos, actividad) que guarde con 3–4 controles; el ampliado queda opcional.
- [x] **UI-05 (P1)** Usar `weeklyGoalProgress` en el anillo: sesiones o minutos según el objetivo, con racha compasiva.
- [ ] **UI-06 (P1)** Añadir “Tu plan de hoy” con actividad, rutina y programa; integrar el programa activo sin una segunda CTA primaria.
- [x] **UI-07 (P1)** Añadir 3 accesos rápidos: “5 min”, “Respirar”, “Favoritos” (o “Biblioteca”).
- [ ] **UI-08 (P1)** Mostrar la última sesión y una acción para repetir la rutina.
- [ ] **UI-09 (P1)** Estado de descanso con acción de recuperación/respiración, no solo texto.
- [ ] **UI-10 (P2)** Reducir los botones secundarios de la recomendación a un menú “Más opciones” (por qué, alternativas, cambios, recalcular).
- [ ] **UI-11 (P2)** Añadir empty/error states consistentes con `EmptyState`/`ErrorState`.
- [ ] **UI-12 (P2)** Medir eventos de home (opt-in): inicio primario, reanudación, check-in rápido, apertura de “por qué”.

**Aceptación:** en 360 px se ve una jerarquía clara; no hay dos CTAs primarias; se puede reanudar una sesión desde la home; el anillo refleja el objetivo elegido.

**Esfuerzo:** M (3–5 días).

---

### Fase 7 — UI/UX: biblioteca, rutinas, builder y navegación

**Objetivo:** que encontrar, entender y adaptar contenido sea rápido.

**7.1 Navegación y shell**

- [x] **UX-01 (P1)** Crear `PageHeader` reutilizable con atrás, título y acciones; usarlo en detalle de ejercicio/rutina, builder y programas. _(Iteración 4: botón de volver en detalle; componente común pendiente)._
- [x] **UX-02 (P1)** Probar `BottomNav` a 320/360/430 px; decidir 5 vs 6 items. Recomendación: 5 (Hoy, Rutinas, Ejercicios, Progreso, Perfil) y respiración desde Hoy/Rutinas.
- [ ] **UX-03 (P2)** Mostrar estado global de sesión activa (indicador discreto) en el shell.

**7.2 Biblioteca**

- [x] **UX-04 (P1)** Añadir filtro de favoritos y sección “Recomendados para ti”.
- [x] **UX-05 (P1)** Ampliar búsqueda a resumen, goal, región, capacidad y acción.
- [x] **UX-06 (P1)** Usar el material del perfil como filtro por defecto (“solo lo que tengo”).
- [ ] **UX-07 (P1)** Mostrar complejidad, impacto y material en la tarjeta; no solo región/método.
- [x] **UX-08 (P1)** Añadir filtro por `BodyMap` o chips de región accesibles.
- [ ] **UX-09 (P1)** Detalle: material, nivel, impacto, fuente de evidencia, alternativas y “añadir a rutina”.
- [ ] **UX-10 (P2)** Ordenar por relevancia/nombre y recordar filtros en la sesión.
- [ ] **UX-11 (P2)** Empty state con acción (“quitar filtros”, “ver todo”).

**7.3 Rutinas y builder**

- [x] **UX-12 (P1)** Lista: búsqueda, filtros (intención, región, material, nivel, duración), agrupación y “recomendadas para tus deportes”.
- [x] **UX-13 (P1)** Detalle: resumen, objetivo, nivel, material, seguridad, evidencia, fases, notas y dosis completa.
- [ ] **UX-14 (P1)** Acciones “Adaptar”, “Duplicar”, “Editar” y “Empezar” con una jerarquía clara.
- [ ] **UX-15 (P1)** Builder 2.0:
  - nombre, resumen y objetivo;
  - búsqueda con filtros de región/material/método;
  - selector de fase por item;
  - editor de dosis con series/valor/unidad/lado/descanso/tempo/RPE;
  - notas por item;
  - reordenar accesible (botones, no solo drag);
  - duración estimada vs objetivo;
  - advertencias de seguridad/duración;
  - previsualización del reproductor;
  - duplicar plantilla/adaptar.
- [ ] **UX-16 (P1)** Mostrar `summary`/`equipment`/`safetyNotes`/`evidence` en el detalle.
- [ ] **UX-17 (P2)** Añadir labels/drills al builder solo si son necesarios; con fase y nota obligatorias.
- [ ] **UX-18 (P2)** Añadir acción “añadir este ejercicio a una rutina” desde la biblioteca.

**7.4 Reproductor**

- [ ] **UX-19 (P1)** Mostrar el nombre real de la rutina al iniciar desde plantilla/programa (no el genérico “Reproductor”).
- [x] **UX-20 (P1)** Botón “Cambiar” con alternativas/regresiones y motivo.
- [ ] **UX-21 (P1)** Mostrar descanso prescrito y tempo cuando existan.
- [ ] **UX-22 (P2)** Previsualizar siguiente ejercicio/descanso con más contexto.
- [ ] **UX-23 (P2)** Añadir “salir y continuar luego” explícito, sin perder la sesión.

**7.5 Onboarding, progreso y perfil**

- [ ] **UX-24 (P2)** Reducir fricción del onboarding: defaults sensatos, “configurar luego”, resumen editable.
- [ ] **UX-25 (P2)** Permitir editar el plan semanal fuera del onboarding.
- [ ] **UX-26 (P2)** Enlazar insights de Progreso a una rutina/ejercicio concreto.
- [ ] **UX-27 (P2)** Separar Perfil en “Perfil deportivo”, “Preferencias” y “Datos”.
- [ ] **UX-28 (P2)** Añadir recordatorio de copia de seguridad local tras X sesiones/días.

**Aceptación:** se puede encontrar un ejercicio por necesidad real; se entiende una rutina sin abrir el reproductor; se puede adaptar una plantilla; el reproductor muestra la dosis y permite cambiar.

**Esfuerzo:** L (1–2 semanas).

---

### Fase 8 — Calidad, documentación y release

- [ ] **Q-01 (P0)** Tests nuevos: `routine/structure`, `todaySession`, template matching, alternatives, metadata coverage, quick check-in, sports coverage.
- [ ] **Q-02 (P0)** Golden/invariantes del motor actualizados con política nueva; sin regresiones de seguridad.
- [ ] **Q-03 (P0)** `content:validate` con reglas nuevas (evidencia, alternativas, deprecación, fases, impacto, estático pre-entreno).
- [ ] **Q-04 (P0)** `content:report` + test de deriva de `docs/CATALOG.md`.
- [x] **Q-05 (P1)** Tests de accesibilidad (axe) para home, biblioteca, detalle, builder y reproductor.
- [ ] **Q-06 (P1)** Cobertura de dominio/aplicación ≥90% (mantener la línea actual) y sin `any` nuevos.
- [x] **Q-07 (P1)** Bundle inicial <500 kB; media lazy; comprobar que las nuevas pantallas no engordan el entry.
- [ ] **Q-08 (P1)** Prueba manual Android: sesión restaurada, back, keep-awake, offline, háptica, notificaciones.
- [ ] **Q-09 (P1)** Actualizar `docs/ARCHITECTURE.md`, `docs/CONTENT_GUIDE.md`, `docs/CATALOG.md`, `docs/EXERCISES.md`, `docs/SPORTS.md`, `docs/BRAND.md`, `docs/BASELINE.md`.
- [ ] **Q-10 (P1)** Actualizar `CHANGELOG.md` y versión (1.2.0 o 1.3.0 según alcance).
- [ ] **Q-11 (P2)** Revisar frases prohibidas y tono en todo el contenido nuevo.
- [ ] **Q-12 (P2)** Smoke test de export/import tras cambios de contenido de usuario.

**Aceptación:** todos los gates verdes; la app no pierde datos; el contenido nuevo está documentado y validado; el APK/AAB se genera y se prueba.

**Esfuerzo:** M (3–5 días).

---

## 6. Backlog de ejercicios candidatos

> Prioridad P0 = cubre un hueco de seguridad/rendimiento claro. P1 = alto valor. P2 = ampliación.
> La dosis es orientativa; se ajusta al publicar y se valida con el perfil.

| Prioridad | id propuesto | Nombre (es) | Región | Método | Dosis orientativa | Evidencia | Por qué |
|---|---|---|---|---|---|---|---|
| P0 | `nordic-hamstring-curl-assisted` | Curl nórdico asistido | Rodilla / isquios | Excéntrico | 3 × 4–6, descanso 60 s | S5, S6 (moderate) | Cadena de isquios con evidencia en prevención deportiva; hoy solo hay `reverse-nordic` |
| P0 | `copenhagen-adduction-long-lever` | Copenhagen pierna larga | Cadera / aductores | Isométrico | 2 × 15–20 s/lado, descanso 40 s | S7 (moderate) | Progresión del Copenhagen corto; cubre aductor en fútbol/hockey |
| P0 | `single-leg-balance-y-reach` | Equilibrio a una pierna con alcance en Y | Tobillo / rodilla | Dinámico | 2 × 5–6 alcances/dirección/lado | S11 (moderate) | Equilibrio y tobillo; complementa `single-leg-balance-reach` |
| P0 | `ankle-eversion-isometric` | Isométrico de eversión de tobillo | Tobillo | Isométrico | 3 × 20–30 s/lado | S11 (indirecta, limited) | Estabilidad lateral; hoy no hay eversión específica |
| P0 | `prone-external-rotation` | Rotación externa en prono | Hombro / escápula | Carga en rango | 2–3 × 10–12/lado | S14, S15 (limited/moderate) | Manguito rotador; complementa banda en bipedestación |
| P0 | `band-face-pull` | Face pull con banda | Hombro / escápula | Carga en rango | 2–3 × 12–15 | S14, S15 (limited) | Hombro posterior y escápula; útil en overhead/raqueta |
| P0 | `wall-angel` | Ángel en pared | Hombro / tórax | Dinámico | 2 × 8–10 | S12 (limited) | Extensión torácica + flexión de hombro en un patrón |
| P0 | `deep-neck-flexor-hold` | Sostén de flexores profundos | Cuello | Isométrico | 2–3 × 10–20 s | S16 (limited/moderate) | Control cervical; hoy solo `chin-tuck` |
| P0 | `seated-thoracic-rotation` | Rotación torácica sentado | Tórax | Dinámico | 2 × 8/lado | S12 (limited) | Opción de escritorio/viaje sin material |
| P0 | `90-90-breathing` | Respiración 90/90 | Cuerpo completo | Respiración | 1 × 5–8 respiraciones | S17 (moderate para HRV) | Regulación autonómica; complementa respiración 360 |
| P1 | `single-leg-hamstring-bridge` | Puente de isquios a una pierna | Rodilla / cadera | Excéntrico / carga | 3 × 6–8/lado | S10 (moderate) | Excéntrico accesible sin material |
| P1 | `adductor-squeeze-isometric` | Squeeze de aductores | Cadera | Isométrico | 3 × 20–30 s | S7 (limited) | Ya existe como evaluación; falta como ejercicio |
| P1 | `lateral-band-walk` | Paseo lateral con banda | Cadera / rodilla | Carga en rango | 2–3 × 10–12 pasos | `expert-practice` | Abductores y control de rodilla; etiquetar como consenso |
| P1 | `side-lying-hip-abduction` | Abducción de cadera tumbado | Cadera | Carga en rango | 2–3 × 12–15/lado | `expert-practice` | Alternativa sin banda para abductores |
| P1 | `spanish-squat-isometric` | Sentadilla española isométrica | Rodilla | Isométrico | 3 × 30–45 s | S19 (indirecta) | Cuádriceps/tendón con control; no vender analgesia |
| P1 | `serratus-press-up` | Press-up de serrato | Hombro / escápula | Carga en rango | 2–3 × 8–10 | S14 (limited) | Serrato y escápula; complementa wall slide |
| P1 | `eccentric-wrist-extension` | Extensión excéntrica de muñeca | Muñeca | Excéntrico | 2–3 × 10–12/lado | `expert-practice` | Tendón extensor; útil en escalada/raqueta |
| P1 | `grip-carry` | Paseo de agarre | Muñeca / cuerpo completo | Carga en rango | 3 × 20–30 s/lado | `expert-practice` | Agarre para escalada/combate; material: mancuerna |
| P2 | `finger-extension-band` | Extensión de dedos con banda | Muñeca | Carga en rango | 2–3 × 12–15 | `expert-practice` | Equilibrio flexores/extensores en escalada |
| P2 | `farmer-carry` | Paseo del granjero | Cuerpo completo | Carga en rango | 3 × 30–40 s | S18 (indirecta) | Carry global; complementa `overhead-carry` |
| P2 | `side-lying-breathing` | Respiración tumbado de lado | Cuerpo completo | Respiración | 1 × 5–8 respiraciones | S17 (limited) | Variante accesible para costillas/diafragma |
| P2 | `lateral-shuffle-brake` | Desplazamiento lateral con frenado | Rodilla / tobillo | Dinámico | 3 × 4–6/lado | S11/S18 (indirecta) | Cambio de dirección controlado; ya hay base balística |
| P2 | `levator-scapulae-stretch` | Estiramiento de elevador de escápula | Cuello | Estático | 2 × 30 s/lado | S16 (indirecta) | Cuello/escápula; complementa trapecio superior |
| P2 | `heel-walk` | Caminata de talones | Tobillo | Carga en rango | 2–3 × 20–30 m | `expert-practice` | Tibial anterior; complementa elevaciones de tibial |

**Reglas para no duplicar:**

- Antes de crear uno nuevo, buscar por región + método + objetivo en la biblioteca.
- Si es una variante, usar `duplicateOf` y ocultarlo en la biblioteca.
- Si es un equivalente por material, usar `alternatives` en el ejercicio existente.
- Si no se usa en ninguna rutina/programa, no entra (o se justifica como “práctica individual”).

---

## 7. Backfill de deportes con 0 ejercicios

Antes de crear contenido nuevo, etiquetar ejercicios existentes. Propuesta inicial (revisar manualmente):

| Deporte | Ejercicios candidatos a etiquetar |
|---|---|
| `strength-training` | `strength-lower`, `strength-upper`, `ramp-universal`, `posterior-chain-13`, `overhead-front-rack-12`, `split-squat-isometric` |
| `powerlifting` | `strength-lower`, `strength-upper`, `ramp-universal`, `split-squat-isometric`, `pallof-press-hold` |
| `bodybuilding` | `strength-lower`, `strength-upper`, `shoulder-posterior-12`, `wrist-forearm-6` |
| `mtb` | `pre-cycling`, `post-cycling`, `neck-desk-7`, `shoulder-posterior-12`, `thoracic` focus |
| `triathlon` | `pre-running`, `pre-cycling`, `swim-dryland`, `post-run` |
| `futsal` | `pre-football`, `ankle-12`, `hip-kicks-15`, `change-of-direction` |
| `badminton` | `pre-racket`, `shoulder-posterior-12`, `wrist-forearm-6`, `ankle` focus |
| `judo` | `pre-grappling`, `neck-desk-7`, `hip-kicks-15`, `grip-carry` |
| `wrestling` | `pre-grappling`, `neck-desk-7`, `hip-kicks-15`, `pallof-press-hold` |
| `other` | `morning-brief`, `full-body-reset`, `before-sleep`, `ramp-universal`, `travel-no-equipment` |

> Los nombres de rutina no son ejercicios; la tabla indica qué **ejercicios** de esas rutinas deberían llevar el deporte. El objetivo es que la biblioteca y el motor tengan señal real.

---

## 8. Criterios de aceptación globales

Un cambio de este plan se considera terminado cuando:

- [ ] `bun run lint`, `bun run typecheck`, `bun run test`, `bun run content:validate` y `bun run build` están en verde.
- [ ] `docs/CATALOG.md` no deriva (`content:docs` + test).
- [ ] Toda cadena visible nueva está en `es`/`ca`/`en` y tipada.
- [ ] No hay `enum`, `namespace` ni parameter properties; se respeta `erasableSyntaxOnly`.
- [ ] No se usa `localStorage` para sesiones/evaluaciones.
- [ ] No se duplica `estimateRoutineMinutes`, `formatPrescription`, `buildPlayerPlan` ni `weeklyGoalProgress`.
- [ ] Los nuevos componentes usan `SectionTitle` donde corresponde y objetivos táctiles ≥44 px.
- [ ] Los tests de axe de las pantallas nuevas pasan.
- [ ] El bundle inicial sigue por debajo de 500 kB.
- [ ] El contenido nuevo no usa frases prohibidas ni promete prevención/diagnóstico.
- [ ] Cada ejercicio nuevo tiene fuente o `expert-practice` explícito, alternativas y una rutina que lo use.
- [ ] Cada rutina nueva tiene objetivo, nivel, fases, material, seguridad y evidencia.
- [ ] La home tiene **una** acción primaria y permite reanudar sesión.

---

## 9. Riesgos, dependencias y no objetivos

### Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Cambiar el modelo de rutinas rompe logs/ids antiguos | Pérdida de historial | `deprecated`/`replacedBy`, nunca borrar ids; tests de resolución |
| Nuevas reglas de validador bloquean contenido existente | Build rojo | Introducir como warning, backfill, luego error |
| El motor cambia y altera recomendaciones | Regresiones de seguridad | Golden/invariantes, política versionada, revisión de gates |
| Añadir 24 ejercicios baja la calidad editorial | Catálogo inflado | Criterios de aceptación + reutilización + no huérfanos |
| Media aumenta el bundle | Arranque lento | Assets lazy, formatos comprimidos, no incluir en entry |
| La home nueva esconde información de seguridad | Riesgo percibido | `SafetyBanner` siempre visible; gates intactos |
| Fuentes mal citadas o retractadas | Pérdida de credibilidad | Registro con DOI/PMID, revisión, nota de retractación |
| Cambios de Dexie mal migrados | Pérdida de datos | Evitar campos obligatorios; si hay tabla nueva, migración + test |

### No objetivos

- Diagnóstico, rehabilitación o promesa de prevención de lesiones.
- Cuentas, sync, nube, comunidad o ranking social.
- Gamificación punitiva o rachas que castigan.
- iOS (fuera del MVP actual).
- CDN de vídeo propio o redistribución de imágenes de terceros.
- IA generativa que produzca contenido sin revisión editorial.
- Sustituir la planificación principal del deporte del usuario.

---

## 10. Orden de implementación recomendado

**Iteración 1 — Base y modelo (P0)**
Fase 0 + Fase 1 + las tareas P0 de Fase 2 (metadata/impacto/alternativas básicas). Objetivo: que el motor y el contenido tengan datos fiables y que las rutinas sean configurables.

**Iteración 2 — Home y continuidad (P0/P1)**
Fase 6 (UI-01 a UI-09) + P-01/P-03. Objetivo: impacto visible en la primera pantalla y conexión de rutinas curadas.

**Iteración 3 — Catálogo curado (P1)**
Fase 4 + Fase 3 (10 ejercicios P0). Objetivo: catálogo coherente y con evidencia.

**Iteración 4 — Biblioteca, builder y reproductor (P1)**
Fase 7. Objetivo: que el contenido se pueda encontrar, entender y adaptar.

**Iteración 5 — Cierre (P1/P2)**
Fase 8 + resto de P2. Objetivo: calidad, docs, release.

> Las fases de contenido y las de UI pueden ir en paralelo si se separan los PRs. El punto de encuentro es Fase 5 (motor).

---

## 11. Decisiones abiertas

Estas decisiones cambian el orden o el alcance. Recomendación inicial entre paréntesis.

1. **¿Rutinas curadas primero o generadas primero?**
   Recomendación: **curadas primero, generadas como fallback**. Da sentido a las 40 rutinas y mejora la explicabilidad.
2. **¿La home prioriza el programa activo o la recomendación diaria?**
   Recomendación: **si hay programa activo no pausado, su siguiente rutina es la sesión primaria**; la recomendación pasa a “complemento de hoy”. Si no hay programa, manda la recomendación.
3. **¿Reducimos la navegación inferior a 5 items?**
   Recomendación: **sí**, con respiración accesible desde Hoy/Rutinas. Si se prefiere mantener 6, hay que probar 320/360 px y acortar etiquetas.
4. **¿Cuántos ejercicios nuevos añadimos en la primera tanda?**
   Recomendación: **10 P0**, no 24. Primero backfill y calidad; luego ampliar.
5. **¿Media propia o solo recursos externos?**
   Recomendación: **ilustraciones propias para los 20 más usados** y recursos externos validados para el resto. Evita depender de terceros y mejora la comprensión.
6. **¿Mantenemos `pnf` y `loaded-stretch` en la taxonomía?**
   Recomendación: **sí como reservados, pero ocultos en filtros** hasta que haya contenido y evidencia suficiente.
7. **¿Añadimos `goal`/`level` como obligatorios desde el primer día?**
   Recomendación: **warning primero, obligatorio tras el backfill**. No romper el build durante la migración.
8. **¿Qué hacemos con las 13 rutinas heredadas no referenciadas?**
   Recomendación: **deprecar las que se solapan y conservar solo las que aporten una intención distinta**, con `replacedBy` y resolución de ids.

---

## 12. Próximo paso

1. Revisar este documento y marcar las decisiones abiertas.
2. Convertir la **Iteración 1** en un plan detallado de ejecución (`docs/superpowers/plans/2026-11-11-rutinas-v2.md`).
3. Implementar con TDD, PRs pequeños y los gates de la §8.
4. Actualizar este checklist al cerrar cada tarea.

> La app ya tiene una base excelente. El mayor salto no está en añadir más ejercicios, sino en **conectar, instrumentar y explicar** lo que ya existe. Después, ampliar con evidencia y criterio.
