# Guía de contenido

Todo el contenido declarativo vive en `src/content/**` y se valida en build. **Nunca**
hardcodees ejercicios, rutinas o evaluaciones dentro de un componente.

## Estructura

```text
src/content/
  exercises/{ankle,hip,thoracic,shoulder,wrist,neck,knee}.ts   # Exercise[] base
  exercises/multisport-*.ts    # Exercise[] por familia deportiva
  exercises/index.ts           # agrega y exporta exercisesById
  routines/routines.ts         # RoutineTemplate[] base
  routines/multisport-plans.ts # planes por deporte/familia
  routines/evidence-plans.ts   # 2 rutinas que usan los ejercicios nuevos
  routines/advanced-plans.ts   # 2 rutinas P1 de cadera/rodilla y muñeca
  routines/focus-plans.ts      # 5 sesiones dedicadas (pie, rodilla, tronco, torácica, aterrizajes)
  routines/labels.ts           # bloques genéricos compartidos
  programs/programs.ts         # TrainingProgram[] (8)
  assessments/assessments.ts   # AssessmentProtocol[] (11)
  sources/sources.ts           # Source[] (registro de fuentes, S1–S19)
  coverage.ts                  # reporte derivado de cobertura
  content-manifest.ts          # ContentManifest (agrega todo + version)
  validation.ts                # validateContent(manifest)
```

## Comandos

```bash
bun run content:validate   # valida el manifiesto; sale con código 1 si hay errores
bun run content:report     # cobertura de metadata, deportes, rutinas y métodos
bun run content:docs       # regenera docs/CATALOG.md
bun run build              # tsc -b && content:validate && vite build
```

Contenido inválido **rompe el build**.

## Localización

`LocalizedText` / `LocalizedList` (en `src/domain/shared/localized.ts`):

```ts
{ es: 'Rodilla a la pared', ca: 'Genoll a la paret', en: 'Knee-to-wall' }
```

- `es` es **obligatorio** (fuente de verdad).
- `ca` y `en` son **obligatorios en el contenido** (ejercicios, rutinas y evaluaciones);
  `content:validate` lo comprueba y rompe el build si falta alguno. `localize()` cae a `es`
  solo como red de seguridad.
- Nombres, resúmenes, instrucciones, cues, errores, señales de parada y notas de seguridad
  están en los tres idiomas.

## Añadir un ejercicio

1. Añade un objeto `Exercise` en el archivo de su región.
2. Rellena como mínimo: `id`, `slug`, `version`, `name.es`, `summary`, `regions`,
   `movements`, `methods`, `goals`, `sports`, `timing`, `equipment`, `instructions.es`,
   `cues.es`, `commonMistakes.es`, `stopSignals.es`, `defaultPrescription`, `evidence`.
3. `regressions` y `progressions` son **ids** de otros ejercicios (deben existir).
4. Si debe poder salir en «Movilidad» o «Estiramientos de hoy», etiquétalo en
   `src/content/exercises/mobility.ts` (ADR 0053): `role`, `targets` (el primero es el principal) y
   `posture`. Un `stretch` es siempre `static`; nada con impacto ni carga.
5. Ejecuta `bun run content:validate`.

## Añadir una rutina

- Usa `RoutineTemplate` con `items` de dos formas:
  - `{ kind: 'exercise', exerciseId, prescription }` — referencia a la biblioteca.
  - `{ kind: 'label', label }` — bloque genérico de calentamiento (raise, respiración…).
- Todo bloque declara `demo`: el clip orientativo que hace Floki (el de un ejercicio parecido o
  uno de `animations/blocks.ts`). Sin él, `content:validate` falla.
- Los bloques compartidos viven en `routines/labels.ts`. Si el movimiento ya es un ejercicio
  de la biblioteca, usa el ejercicio: trae animación y cuenta en el historial.
- El validador rompe el build (ADR 0049) si `estimatedMinutes` se aleja más de un 20 % (o
  1,5 min) de la suma de dosis, si falta material en `equipment`, si se usa un ejercicio con
  `duplicateOf` o si dos rutinas comparten más del 45 % de los ejercicios.
- Al cambiar los items de una rutina publicada, sube su `version` y conserva el `id`.
- Al quitar una rutina de un programa, añádela a `legacyRoutineIds`: las sesiones ya hechas
  siguen contando.

## Media (opcional)

El campo `media` queda disponible para futuros assets propios (imagen/vídeo) del ejercicio.
Ahora mismo está vacío: la app no muestra imagen y los visuales se resuelven con los
**recursos externos** enlazados (ver abajo), que no se redistribuyen.

### Recursos externos

Cada ejercicio puede enlazar recursos de terceros (`externalResources`) que **se abren fuera
de la app** (no se redistribuyen):

```ts
externalResources: [
  { url: 'https://…', source: 'Nombre de la fuente', type: 'video', status: 'validated', note: { es: '…' } },
]
```

- `type`: `video | playlist | article | exercise-page | exercise-category | hospital-patient-info | pdf-handout`.
- `status`: `validated | candidate | needs-review` (se muestra en la ficha del ejercicio).
- `content:validate` comprueba URL `http(s)`, fuente no vacía y tipos/estados válidos.

## Reglas de seguridad y lenguaje

- No afirmes diagnóstico, rehabilitación ni prevención garantizada.
- Usa «puede ayudar» cuando la evidencia sea indirecta.
- Cada ejercicio incluye `stopSignals` (cuándo parar) y `evidence` (`EvidenceLevel`).
- No inventes fuentes: si citas una, regístrala antes en `sources/sources.ts`.

## Modelo de rutina v2

`RoutineTemplate` admite, además de los campos históricos:

- `goal?: Goal`: objetivo principal (dorsiflexión, rotación de cadera, etc.).
- `level?: 'beginner' | 'intermediate' | 'advanced'`.
- `deprecated?: boolean` y `replacedBy?: string`: retiran una rutina de las listas sin
  romper ids antiguos.
- `RoutineItem.phase?: SessionPhase`: fase explícita. Si falta, se deriva de las fases
  del ejercicio; los labels usan un fallback por tipo de rutina
  (`src/domain/routine/structure.ts`).

La UI agrupa por fases consecutivas y muestra resumen, objetivo, nivel, material,
seguridad, evidencia y notas. No dupliques esa lógica: usa `groupRoutineByPhase`,
`routineGoalFor` y `routineLevelFor`.

## Evidencia y fuentes

- Cada `evidence` puede llevar `sourceId` y `note`.
- Las fuentes viven en `sources/sources.ts` con `doi`, `pmid`, `year`, `kind` y `url`.
- `content:validate` comprueba que el `sourceId` exista y avisa si una evidencia
  `moderate`/`high` no declara fuente.
- No se sube un nivel para que parezca más científico: si no hay fuente que lo apoye,
  se usa `limited`/`expert-practice` con una nota honesta.
- El metaanálisis de Copenhagen PMID 40827942 está retractado (PMID 41975640): no se
  usa como evidencia principal.

## Metadata V2 de ejercicios

Además de `regions`/`methods`/`goals`, cada ejercicio debe declarar:

- `capacities`: capacidades que trabaja.
- `actions`: acción dominante cuando exista; puede quedar vacío en drills de movilidad.
- `phases`: fases de sesión en las que encaja.
- `complexity` (1–5) e `impact` (`none`/`low`/`moderate`/`high`).
- `alternatives`: ids equivalentes por material/región. Hoy es 0/94 y queda como
  deuda de la Iteración 2; el campo existe y el motor lo usará cuando se complete.

`bun run content:report` muestra los huecos; el test de cobertura impide que vuelvan a
crecer en `capacities`, `phases`, `complexity` e `impact`.

## Animación de un ejercicio (ADR 0044 y 0051)

Cada ejercicio del catálogo necesita un clip con su mismo `id` en
`src/content/animations`, con su dibujo y su parte 3D (`depth`). Sin alguna de las dos,
`content:validate` falla.

1. Elige el archivo por patrón (`ankle`, `hips`, `knees`, `spine`, `shoulders`, `upper`,
   `dynamic`) y la vista: `side` (mira a la derecha) o `front`.
2. Describe la postura con ángulos (positivo = flexión) y fija los apoyos en `rig`:
   `anchor` es el punto que no se mueve; `hands` y `feet`, los que tocan suelo, pared o
   cuerpo.
3. Usa `rep(inicio, final)` para repeticiones y `hold(postura)` para posturas mantenidas.
   Lo que apunta a quien mira se dibuja con escorzo (`thighLenL: 0.35`).
4. Trabaja con el lado derecho: el izquierdo sale en espejo.
5. Míralo en `/dev/floki-lab` y pasa `bun run content:validate`.
6. Añade `depth` (ver abajo): es lo que ve casi todo el mundo; el dibujo es el respaldo. Las
   instrucciones mandan sobre los dos. Revísalo en `/dev/floki-3d`.

### Llevarlo al 3D (`depth`)

Empieza por el preajuste de su postura en `depth-presets.ts` y cambia solo lo suyo (cámara, `width`,
`toeOut`): `standing`, `seated`, `lying`, `onAllFours` para clips de perfil y `facing` para los de
frente. Si el dibujo no puede contar el gesto, escríbelo entero con `kind: 'own'`.

- **`extra(progreso)`** añade lo que sale del plano: `pelvis`/`spine`/`chest`/`neck`/`head`
  (flexión, giro, inclinación), `shift`, `foot`, `toes`/`bigToes`, `shoulders` (deslizamiento de la
  escápula) y `hands`/`feet`. Para varios momentos usa `keys([[0, …], [0.5, …]])` y repite en todos
  los mismos campos.
- **`hands`/`feet`**: `to` va en el escenario o, con `on: 'head' | 'chest' | …`, pegado a ese hueso.
  Sin `tilt` la mano sigue al antebrazo.
  Con `aligned` la mano sigue la línea del brazo; con `straight`, el codo va estirado.
- **`pivot`** gira la pelvis sobre la cadera de apoyo sin mover la rodilla; **`straight`** desliza los
  hombros para que los brazos queden rectos; **`elbows`** fija hacia dónde doblan los codos.
- **Posturas base** (`stances.ts`), para lo que se escribe entero en 3D: `uprightStance`,
  `chairStance`, `halfKneelingStance`, `sideLyingStance` y `ninetyStance`; `inChair`, `headShot` y
  `onSide` les ponen el encuadre y `swapStance` da el otro lado. Una mano no puede cambiar de `on`
  entre posturas: el validador avisa.
- **La palma** es el lado -Z de la mano. `palms` dice hacia dónde mira (`palmsTo([1, 0, 0])`, hacia
  dentro las dos), `roll` la gira en grados y `bent` dobla la muñeca. Si la mano toca algo, que lo
  toque la palma.
- **Objetos** (`scene`): pared, cajón o mesa, silla, barra, pelota o rulo, banda y pesas se dibujan
  solos. Una pared entre la cámara y Floki se vuelve cristal.
- `content:validate` falla si un apoyo no llega, una mano de apoyo flota, algo cruza el suelo, la
  cabeza cruza una pared o una mano o pesa se mete en la cabeza. Los tests exigen además que la zona
  marcada y Floki entero salgan en el encuadre inicial, salvo en primeros planos.
- La cabeza en 3D es más ancha que en el dibujo: las manos junto a ella van a unas 50 unidades del
  centro, no a 30.
