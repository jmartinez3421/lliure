# Ejercicios propios y «Tus rutinas» en Hoy — Diseño

Fecha: 2026-11-12
Estado: aprobado en conversación; pendiente de plan de implementación.

## Intención y por qué

Dos necesidades de producto:

1. **Ejercicios propios.** Hoy el catálogo es cerrado (118 ejercicios validados en
   build). El usuario quiere crear ejercicios con el mismo formato editorial que
   los de fábrica —nombre, resumen, instrucciones, señales, errores, cuándo
   parar y dosis— para usarlos en sus rutinas, sin esperar a que el equipo los
   añada al catálogo.
2. **«Tus rutinas» en Hoy.** El usuario quiere tener a mano las rutinas que
   elige, sin pasar por la pantalla de rutinas. Se reutiliza el sistema de
   favoritos existente (`Favorite` con `refType: 'routine'`), que ya está
   disponible en plantillas y rutinas propias.

El valor está en dar autonomía al usuario sin romper la promesa de seguridad de
la app: los ejercicios propios **no se revisan ni se recomiendan
automáticamente**. Solo se usan cuando el usuario los elige explícitamente.

## Objetivos

- Crear, editar y borrar ejercicios propios con descripción completa y
  traducciones es/ca/en.
- Que aparezcan en biblioteca, ficha, constructor de rutinas, detalle de rutina
  y reproductor.
- Avisar de forma persistente y visible de que no son contenido validado ni
  entran en el recomendador.
- Mostrar en Hoy hasta cuatro rutinas favoritas con acceso directo a ficha y a
  empezar sesión.
- Incluir los ejercicios propios en exportación, importación y borrado por
  categoría.
- Mantener intactas las sesiones históricas al borrar un ejercicio propio.
- Que las sesiones con ejercicios propios cuenten en Progreso (desglose por
  región, método y progresión), sin que esos ejercicios entren en el
  recomendador.

## No objetivos

- Recomendar ejercicios propios en Hoy (`generateRecommendation` y `planDay`
  siguen recibiendo solo el catálogo de fábrica).
- Compartir, sincronizar o publicar ejercicios entre usuarios.
- Subir imágenes, vídeos o recursos externos para ejercicios propios.
- Editar, duplicar o borrar ejercicios de fábrica.
- Gestionar evidencias, relaciones (regresiones/progresiones/alternativas),
  deportes, fases, capacidades o acciones para ejercicios propios.
- Reescribir o recalcular las métricas de Progreso: solo se amplía el catálogo
  con el que se resuelven los ids.
- Historial de versiones o papelera de ejercicios propios.
- Cambiar el orden o la personalización de Hoy más allá de la selección de
  favoritos.

## Anti-objetivos

- Contaminar el catálogo del motor de recomendación con contenido no validado.
- Duplicar la lógica de resolución de ejercicios en cada pantalla.
- Guardar ejercicios propios en `localStorage` o fuera de Dexie.
- Duplicar el ejercicio dentro de cada rutina propia como copia desacoplada.
- Introducir texto traducido en el dominio.
- Crear una segunda noción de «rutina fijada» paralela a los favoritos.

## Restricciones del proyecto

- Arquitectura por capas: dominio puro, puertos en `src/application`,
  implementación Dexie en `src/infrastructure`, orquestación en `src/features`.
- Persistencia solo por puertos; nueva tabla implica nueva versión Dexie y subir
  `SCHEMA_VERSION` (ADR 0010, ADR 0011).
- El contenido de fábrica se valida en build (`content:validate`); los datos de
  usuario no pasan por ese validador.
- Toda cadena visible pasa por `t()`; las tres locales deben tener el mismo
  conjunto de claves.
- UI mobile-first, objetivos táctiles ≥ 44 px, tokens semánticos, sin hex en
  componentes.
- Una sola acción primaria en Hoy (ADR 0025): «Tus rutinas» usa acciones
  secundarias.
- `verbatimModuleSyntax`, `strict`, sin `enum`; imports con `@/`.

## Enfoques considerados

### A — Catálogo combinado en contexto (elegido)

Un `ExerciseCatalogProvider` carga una vez los ejercicios propios desde Dexie y
expone el catálogo combinado (fábrica + propios) mediante un hook. Biblioteca,
ficha, constructor, detalle de rutina y reproductor consumen ese hook. Hoy
mantiene el catálogo de fábrica para el motor.

- Ventaja: una sola mezcla, una sola carga, el reproductor resuelve ejercicios
  propios sin lógica repetida.
- Coste: nuevo provider y sustituir los consumidores directos de
  `exercisesById`.

### B — Mezclar en cada pantalla

Cada pantalla carga los propios con un hook local y mezcla con el contenido.

- Ventaja: menos infraestructura.
- Desventaja: seis implementaciones de la misma mezcla y riesgo de olvidar el
  reproductor. Descartado.

### C — Copiar el ejercicio dentro de la rutina propia

Guardar una instantánea del ejercicio en cada item de rutina.

- Ventaja: no hace falta catálogo combinado.
- Desventaja: duplica contenido, se desincroniza al editar y ensucia el modelo.
  Descartado.

## Diseño

### 1. Modelo de dominio

Nuevo tipo en `src/domain/exercise/custom.ts`:

```ts
type CustomExercise = Exercise & {
  createdAt: string
  updatedAt: string
}
```

Se reutiliza el tipo `Exercise` completo para no bifurcar la UI ni el
reproductor. Los campos que el formulario no edita se rellenan con valores
seguros y vacíos:

| Campo | Valor para un ejercicio propio |
| --- | --- |
| `id` | `custom-<newId()>` |
| `slug` | igual que `id` |
| `version` | `1` |
| `aliases` | `[]` |
| `sports` | `['general']` |
| `timing` | `['dedicated']` |
| `movements` | `[]` |
| `capacities`, `actions`, `phases` | `undefined` |
| `impact`, `complexity` | lo que elija el usuario o `undefined` |
| `regressions`, `progressions`, `alternatives` | `[]` |
| `contraindicationTags` | `[]` |
| `evidence` | `[]` |
| `media` | `[]` |
| `externalResources` | `undefined` |

El dominio expone una función pura para construir el `CustomExercise` a partir
del borrador del formulario y otra para validarlo. La validación devuelve claves
i18n, nunca texto traducido.

### 2. Persistencia

- Nueva tabla Dexie `customExercises: 'id, updatedAt'`.
- `SCHEMA_VERSION` pasa a **13** y `MIGRATIONS` añade `013_custom_exercises`.
  La migración solo crea la tabla (sin modificar datos previos).
- El puerto `ExerciseRepository` crece:

```ts
listCustom(): Promise<CustomExercise[]>
getCustomById(id: string): Promise<CustomExercise | undefined>
saveCustom(exercise: CustomExercise): Promise<void>
deleteCustom(id: string): Promise<void>
clearCustom(): Promise<void>
```

`list()` y `getById()` siguen devolviendo **solo el catálogo de fábrica**. La
mezcla es responsabilidad de la capa de presentación, de modo que el motor de
recomendación nunca reciba ejercicios propios por accidente.

- `createContentExerciseRepository` se sustituye por un repositorio que recibe
  la base de datos y mantiene el contenido estático para `list/getById`.

### 3. Catálogo combinado

Nuevo `src/app/providers/ExerciseCatalogProvider.tsx` montado dentro de
`PersistenceProvider`, por encima de `AnalyticsProvider`:

```ts
type ExerciseCatalogValue = {
  exercises: Exercise[]        // fábrica + propios
  byId: ReadonlyMap<string, Exercise>
  custom: CustomExercise[]
  isCustom: (id: string) => boolean
  loading: boolean
  reload: () => Promise<void>
}
```

- Carga los propios con `repositories.exercises.listCustom()`.
- Tolerante: sin repositorios devuelve solo el catálogo de fábrica y no rompe.
- `useExerciseCatalog()` sin provider devuelve un catálogo estático de fábrica
  (fallback), para no romper tests de componentes aislados.
- `reload()` se llama tras guardar o borrar un ejercicio propio.

Consumidores que pasan a usar el hook:

- `ExercisesPage`
- `ExerciseDetailPage`
- `RoutineBuilderPage`
- `RoutineDetailPage`
- `ExerciseInstructionsDialog`
- `PlayerPage` y `usePlayer`
- `ProgressPage`, `TrendsSection` y `ProgressionSection`

`RecommendationView` y `TodayPage` (motor y `planDay`) siguen usando el
contenido de fábrica. Progreso usa el catálogo combinado solo para **resolver
nombres y atributos** de sesiones ya registradas; no interviene en ninguna
decisión de recomendación.

### 4. Formulario reutilizable

Componente `CustomExerciseForm` en `src/features/exercises/` reutilizado en dos
superficies:

- Página `/exercises/new` y `/exercises/:slug/edit`.
- Modal desde el constructor de rutinas, para no perder la rutina a medio crear.

Campos:

**Contenido traducido (pestañas es/ca/en)**

- Nombre (obligatorio en español).
- Resumen (obligatorio en español).
- Instrucciones: un ítem por línea (obligatorio al menos uno en español).
- Señales / puntos clave (opcional).
- Errores comunes (opcional).
- Cuándo parar: obligatorio al menos uno en español; se prefija una señal
  genérica segura y editable.

**Clasificación (común a los tres idiomas)**

- Regiones: selección múltiple; al menos una.
- Métodos: selección múltiple; al menos uno.
- Equipamiento: selección múltiple; por defecto `none`.
- Objetivos: selección múltiple; opcional.

**Dosis por defecto**

- Modo (`reps`, `duration`, `breaths`, `distance`); la unidad se deriva
  automáticamente (`reps`, `seconds`, `breaths`, `meters`) para evitar
  combinaciones inválidas.
- Series, valor, por lado, descanso y tempo opcional.
- Valores iniciales: duración, 2 series, 30 segundos, por lado, 15 s de
  descanso.

**Opcionales**

- Impacto (`none`/`low`/`moderate`/`high`).
- Complejidad (1–5).
- Unilateral.

**Aviso**

Bloque visible al principio y al final del formulario: «Los ejercicios propios
no se revisan ni se recomiendan automáticamente. Úsalos solo en tus propias
rutinas y bajo tu responsabilidad.» No es un checkbox que se pueda desactivar.

**Validación y traducciones**

- Español obligatorio en nombre, resumen, instrucciones y cuándo parar.
- Catalán e inglés opcionales; si faltan, `localize`/`localizeList` caen al
  español. Se guardan como `undefined`, no como cadenas vacías.
- El indicador de completado de cada pestaña exige nombre + resumen +
  instrucciones en ese idioma.
- Al guardar con el español incompleto se marca error y se activa la pestaña
  `es`.
- Listas: se dividen por líneas, se recortan y se descartan vacías.

### 5. Editor de idiomas

Nuevo `src/components/ui/LanguageTabs.tsx`, adaptado de
`administration-ui/src/components/form/LanguageTabs` de SnapQr:

- HeroUI `Tabs`, `Tabs.ListContainer`, `Tabs.List`, `Tabs.Tab`,
  `Tabs.Indicator` y `Tabs.Panel`.
- Cada pestaña muestra el código (`ES`/`CA`/`EN`), el nombre del idioma y un
  icono de estado (completo vs. pendiente).
- Barra de progreso «X de 3 idiomas completos» con `ProgressBar`.
- Estilos con tokens de Lliure: `bg-accent-soft`, `text-accent`,
  `text-muted`, `text-danger`, `text-success`, `border-border`. Sin Emotion ni
  styled-components (SnapQr los usa; aquí se traduce a Tailwind).
- Props: `selectedKey`, `onSelectionChange`, `getComplete`, `hasError`,
  `ariaLabel`, `renderPanel`.

### 6. Superficies de creación y edición

- **Biblioteca de ejercicios**: acción «Nuevo ejercicio» junto al título.
  Filtro «Solo míos» en la zona de filtros.
- **Ficha de ejercicio**: si es propio, distintivo «Propio», aviso de no
  revisado, botones «Editar» y «Borrar», y se oculta la sección de evidencias y
  recursos (vacíos por definición).
- **Constructor de rutinas**: botón «Crear ejercicio propio» junto al buscador.
  Abre el formulario en modal. Al guardar: `reload()` del catálogo, se añade el
  ejercicio a la rutina con su dosis por defecto y se cierra el modal. Los
  items ya añadidos se conservan.
- **Detalle de rutina**: los ejercicios propios se resuelven con el catálogo
  combinado y abren el diálogo de instrucciones como los de fábrica.
- **Reproductor**: resuelve nombres e instrucciones con el catálogo combinado.
  Si un ejercicio ya no existe (p. ej. borrado durante una sesión activa),
  muestra una etiqueta «Ejercicio no disponible» en lugar del id.

Rutas nuevas (code-splitting como el resto):

- `/exercises/new`
- `/exercises/:slug/edit`

La ruta estática `new` tiene prioridad sobre `:slug`.

### 7. Borrado

Confirmación explícita con este alcance:

1. Se borra el ejercicio de `customExercises`.
2. Se elimina de las rutinas propias que lo contengan (y se actualiza
   `updatedAt` de esas rutinas).
3. Se eliminan los favoritos que apunten al ejercicio.
4. **No** se tocan sesiones ni historiales: los logs conservan sus ids.
5. Si hay una sesión activa con ese ejercicio, el reproductor usa el fallback
   «Ejercicio no disponible».

El borrado individual y el borrado masivo de la categoría en `/data` comparten
el mismo comportamiento en cascada. La operación es **atómica**: se ejecuta en
una sola transacción Dexie que abarca `customExercises`, `customRoutines` y
`favorites`, para que un fallo a mitad no deje referencias colgando. El puerto
`deleteCustom`/`clearCustom` documenta esa cascada.

El texto de confirmación enumera los puntos 2 y 3 para que no haya sorpresas.

**Rutinas que quedan vacías.** Una rutina propia puede quedarse sin items tras
la cascada. No se borra automáticamente: se conserva para que el usuario pueda
editarla, pero:

- su detalle deshabilita «Empezar» y muestra un aviso con enlace a editar;
- no aparece en «Tus rutinas» aunque sea favorita;
- el reproductor ignora planes sin ningún item de ejercicio (guarda defensiva)
  y muestra el estado «sin sesión» en lugar de iniciar una sesión vacía.

### 8. «Tus rutinas» en Hoy

- Fuente: `useFavorites()` filtrando `refType === 'routine'`.
- Se resuelven plantillas de `@/content` y rutinas propias de Dexie por id.
- Se descartan favoritos huérfanos (rutina borrada), rutinas sin ningún
  ejercicio y plantillas obsoletas.
- Orden: favorito más reciente primero.
- Máximo 4 tarjetas; enlace «Ver todas» a `/routines`.
- Cada tarjeta: nombre, duración estimada (`estimateRoutineMinutes`), enlace al
  detalle y botón secundario «Empezar».
- Empezar reutiliza `useStartSession()` con los items de la rutina y
  `restMode`/`titleKey` con el mismo criterio que el detalle de rutina.
- Si no hay favoritos resolubles, la sección **no se renderiza** (sin estado
  vacío en Hoy).
- Posición: justo después de los tres accesos rápidos y antes de la tarjeta de
  programa/recomendación. Usa botones secundarios para no competir con la acción
  primaria de Hoy.
- Si los favoritos incluyen rutinas propias y estas aún están cargando, se
  muestran las plantillas resueltas y se completan al terminar la carga.

### 9. Exportación, importación y gestión de datos

- `ExportData` añade `customExercises: CustomExercise[]`.
- `EXPORT_SCHEMA_VERSION` pasa de 2 a **3**; los exports antiguos se normalizan
  con `[]`.
- `normalizeImportBundle`, `EMPTY_DATA` y `summarizeBundle` incluyen la nueva
  colección.
- El servicio Dexie: `collect`, `clearAll`, transacción de importación y
  `bulkPut` incluyen `customExercises`.
- `/data`: nueva categoría de borrado `customExercises` con
  `repositories.exercises.clearCustom()` (misma cascada atómica que el borrado
  individual); texto de ayuda y recuento.
- Importar dos veces en modo `merge` no duplica (idempotente por id).

### 10. i18n

Nuevos grupos de claves en `es`, `ca` y `en` (mismo conjunto exacto):

- `customExercises.*`: títulos, aviso, campos, validaciones, botones, borrado.
- `exercises.library.mine`, `exercises.library.new`, `exercises.detail.custom`,
  `exercises.detail.unreviewed`, `exercises.detail.edit`,
  `exercises.detail.delete`, `exercises.detail.deleteConfirm`,
  `exercises.detail.unavailable`.
- `today.pinned.*`: título, «Ver todas», «Empezar», duración.
- `data.categories.customExercises`.

Los nombres de regiones, métodos, equipamiento, objetivos e impacto reutilizan
`enums.*`.

### 11. Tests

- Dominio: validación del borrador y construcción del `CustomExercise`
  (obligatorios, fallback de idiomas, defaults seguros, dosis derivada).
- Persistencia: guardar/listar/editar/borrar propios; `list()` sigue devolviendo
  solo fábrica; migración v13.
- Catálogo: mezcla, `byId`, `isCustom`, tolerancia sin provider.
- UI: crear desde `/exercises/new`, editar, borrar con cascada; filtro «Solo
  míos»; distintivo «Propio».
- Constructor: abrir modal, crear, se añade a la rutina y **no se pierden** los
  items previos.
- Reproductor: sesión con ejercicio propio muestra nombre e instrucciones; un
  plan sin items de ejercicio no inicia.
- Hoy: sin favoritos no hay sección; con favorito de plantilla y de rutina
  propia se muestran y «Empezar» navega al reproductor; una rutina vacía no
  aparece.
- Progreso: una sesión con ejercicio propio cuenta en el desglose por
  región/método y no rompe la tarjeta de progresión. Un id borrado se ignora
  sin romper la pantalla.
- Export/import: ida y vuelta de `customExercises`, import antiguo sin la clave,
  merge idempotente.
- Accesibilidad: añadir `/exercises/new` a `a11y.test.tsx`; el modal del
  constructor mantiene foco y etiquetas.
- i18n: las tres locales con el mismo conjunto (test existente).

### 12. Documentación

- Este documento.
- ADR `0038-ejercicios-propios-y-rutinas-favoritas.md` con las decisiones:
  catálogo combinado, exclusión del motor, modelo reutilizado, borrado en
  cascada, favoritos como «Tus rutinas».
- Actualizar `AGENTS.md` y `docs/ARCHITECTURE.md` con la tabla, el provider, el
  esquema v13 y el aviso de no recomendación.

## Decisiones tomadas en conversación

- Los ejercicios propios no se recomiendan; se avisa al usuario.
- «Tus rutinas» reutiliza los favoritos existentes; no hay tabla nueva.
- Alcance del formulario: contenido completo + clasificación + dosis. Sin
  campos avanzados de recomendación/evidencia/relaciones.
- Catálogo combinado mediante contexto (opción A).
- Los ejercicios propios cuentan en Progreso (región, método y progresión),
  pero no en el recomendador.
- Borrado individual y masivo en cascada, atómico.
- Las rutinas que quedan vacías se conservan, no se pueden empezar y no salen
  en Hoy.

## Decisiones que quedan al implementador

- Composición exacta de los componentes del formulario (secciones, orden
  interno, chips vs. checkboxes) respetando mobile-first y 44 px.
- Reutilizar `Modal` de HeroUI para el formulario en el constructor y para la
  confirmación de borrado.
- Cómo etiquetar visualmente el estado «completo» de cada idioma dentro del
  editor (icono + texto accesible).
- Limpieza o no de favoritos huérfanos al cargar Hoy (se pueden ignorar sin
  borrarlos).

## Riesgos y mitigaciones

- **El reproductor resuelve tarde los propios**: el provider carga de forma
  asíncrona; mientras tanto hay fallback de fábrica. En una sesión restaurada
  con id propio, el nombre puede aparecer como «Ejercicio no disponible» hasta
  que termine la carga; el provider debe notificar el cambio y la UI
  re-renderizar.
- **Borrado durante sesión activa**: cubierto con el fallback; no se bloquea el
  borrado.
- **Favoritos huérfanos**: se filtran; no se borran automáticamente.
- **Tamaño del bundle**: el provider añade poco código; las pantallas siguen
  con code-splitting.
- **Confusión con contenido validado**: aviso permanente en formulario, ficha y
  distintivo en biblioteca.
