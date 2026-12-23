# Arquitectura

## Capas y reglas de dependencia

```text
domain          ←  no conoce React, HeroUI, Capacitor ni persistencia
application     ←  depende solo de domain (casos de uso + puertos)
infrastructure  ←  implementa los puertos (Dexie, Capacitor, notificaciones, …)
features        ←  orquesta casos de uso + UI (React / HeroUI)
content         ←  datos declarativos, validados en build
components      ←  UI reutilizable sin lógica de dominio
```

La dirección de dependencias es `domain ← application ← {infrastructure, features}`.
`content` se valida antes de transformarse. No crear un cajón `utils` sin dominio claro.

## Estructura de carpetas

```text
src/
  app/{providers,router,layout,config}/
  domain/{sports,exercise,routine,session,assessment,recommendation,safety,profile,breathing,shared}/
  application/{use-cases,ports,services}/
  infrastructure/{persistence,notifications,haptics,keep-awake,media,export-import,platform}/
  features/{onboarding,today,routines,exercises,player,breathing,progress,profile}/
  components/{ui,feedback,charts}/
  content/{exercises,routines,assessments,sources}/
  hooks/
  lib/
  styles/
  tests/
```

## Flujo de datos

`UI → caso de uso → puerto → adaptador`. El estado derivado (adherencia, tendencias,
volumen) se calcula, no se persiste, salvo caché invalidada explícitamente. Los
componentes nunca acceden a Capacitor ni al almacenamiento de forma directa.

## Persistencia (ADR 0010)

- Puertos en `src/application/ports` (repositorios + `ExportImportService`).
- Adaptador **Dexie** en `src/infrastructure/persistence/dexie`; funciona en web y en el
  WebView de Capacitor. Sustituible por SQLite detrás de los mismos puertos.
- Esquema forward-only `001_initial`; `meta` guarda `schemaVersion`,
  `appliedMigrations` y `contentVersion`. `initializePersistence` es idempotente.
- Esquema **v2** (`002_active_session`) añade la tabla `activeSessions` para la sesión
  activa restaurable, tras el puerto `ActiveSessionStore` (ADR 0013).
- Esquema **v5** (`005_breathing`) añade respiración (ADR 0022), **v6**
  (`006_session_integrity`) marca los logs previos como `legacy-assumed` (ADR 0023) y
  **v7** (`007_restriction_strategy`) rellena la estrategia de las restricciones (ADR 0024),
  **v13** (`013_custom_exercises`) añade los ejercicios propios (ADR 0038) y **v14**
  (`014_gamification_and_wellness`) el juego y las prácticas de Calma (ADR 0042).
- Export/import JSON (`schemaVersion`, `contentVersion`, `exportedAt`, schema **v4**); incluye
  `customExercises`; la importación es destructiva y permite backup previo.
- El contenido estático no se persiste: se sirve del bundle.
- `localStorage` queda prohibido para sesiones y evaluaciones.
- `PersistenceProvider` monta la persistencia y es tolerante a su ausencia (ADR 0011):
  si no hay IndexedDB, `status = 'unavailable'` y la app degrada sin romperse. Las features
  usan `useRepositories()` (estricto) o `useRepositoriesOrNull()`/`useProfile()` (tolerante).

## Navegación (ADR 0040)

- Cuatro destinos: Senda (`/`), Calma (`/wellness`), Explorar (`/explore?tab=`) y Guarida
  (`/den`). `activeNavId` (`src/app/layout/nav-items.ts`) decide el activo.
- Las rutas de la 1.x redirigen (`legacyRedirects` en `src/app/router/routes.tsx`).

## Onboarding y editor de perfil (ADR 0040)

- Onboarding de 3 pasos (`src/features/onboarding`): objetivo y aviso → minutos → deportes
  opcionales. Guarda `UserProfile`, `WeeklyPlan` y `AppSettings` y navega a Senda.
- El perfil se edita en `/settings/profile` (`features/profile/ProfileEditorPage.tsx`):
  deportes → semana → objetivos → equipo → zonas sensibles → preferencias → evaluación →
  plan. `mergeProfileEdit` conserva `id` y fecha de alta; no toca `AppSettings`.
- La lógica pura de ambos vive en `onboarding/model.ts` y es la que se testea.

## Internacionalización (i18n)

- Idiomas: **español (`es`), catalán (`ca`), inglés (`en`)**; fallback `es` (ADR 0008).
- i18next + react-i18next, locales tipados contra `en` (`src/app/i18n/locales/*`).
- El dominio devuelve **claves de mensaje + parámetros**, nunca texto traducido; la
  traducción vive en la UI.
- La elección de idioma se persiste temporalmente en `localStorage` (`lliure.lang`) y
  migrará al `SettingsRepository`.
- `es` va en el bundle inicial (es el fallback); `ca` y `en` se cargan bajo demanda.
  `main.tsx` espera a `i18nReady` antes de pintar.

## Estructura implementada (Fases 1–2)

```text
src/
  app/
    App.tsx                 composición providers + router
    i18n/                   init de i18next y locales (es/ca/en)
    layout/                 AppShell + BottomNav
    providers/              AppProviders, ThemeProvider (HeroUI useTheme)
    router/                 routes.tsx + router.tsx (React Router v8)
  components/
    feedback/               ErrorBoundary, ErrorState, EmptyState, NotFound, RouteError
    ui/                     icons, ThemeToggle, LanguageSwitcher, PagePlaceholder
  domain/
    shared/                 LocalizedText, taxonomía, evidencia, locales
    exercise/ routine/ assessment/ session/ safety/ profile/ recommendation/
  content/
    exercises/ routines/ assessments/ sources/   datos + validation.ts + manifest
  features/                 today, routines, exercises, progress, profile, player, onboarding
  application/ports/        repositorios + ExportImportService
  infrastructure/persistence/  Dexie (db, repos, export/import, initialize)
  hooks/ lib/               (carpetas reservadas)
  styles/globals.css        Tailwind v4 + @heroui/styles
  tests/                    setup + tests de i18n, dominio, contenido, persistencia y shell
scripts/validate-content.ts  runner de content:validate
```

## Motor de recomendación

Función **pura** y explicable.

- Entradas: perfil/fecha, `DailyCheckIn`, próxima actividad, carga reciente por
  región/método, tiempo disponible, equipo y restricciones.
- Salida: `Recommendation { status, primary?, alternatives, reasons, excludedMethods, safetyMessage? }`.
- Pasos: (1) banderas rojas → (2) semáforo verde/ámbar/rojo → (3) demanda de la próxima
  actividad → (4) carga reciente por región/método → (5) excluir fatiga contraproducente →
  (6) un objetivo primario y máximo uno secundario → (7) filtrar por tiempo/equipo/
  restricciones → (8) ajustar volumen por dolor/fatiga/DOMS → (9) validar duración →
  (10) explicar selección y exclusiones.
- Los umbrales viven en una **política versionada** centralizada.

Casos de test obligatorios: kickboxing en 2 h + aductor rígido (dinámico, no excéntrico
intenso); overhead + hombro sin dolor (torácica/escápula/rotación/ramp-up); dolor 4
(reducir 30–50 % y rango cómodo); dolor 6 (`stop`); día doble (preparación mínima); noche
libre (estático suave + respiración); DOMS alto de gemelo antes de montaña (excluir
excéntricos).

Implementado en `src/domain/recommendation/engine.ts` (ADR 0012): función pura con
catálogo inyectado, políticas versionadas (`DEFAULT_RECOMMENDATION_POLICY` +
`DEFAULT_SAFETY_POLICY`), motivos/exclusiones como claves i18n y salida determinista.
Cubierto por `src/tests/recommendation.test.ts`. La UI de Hoy (`features/today`) recoge
el check-in y pinta el resultado; el reproductor consume los items.

**Motor v2 (ADR 0027):** política centralizada **v3.0.0** (sin constantes dispersas);
pipeline explícito (gates → objetivo → demanda → elegibilidad → scoring → dosificación →
composición → alternativas → explicación); señales de **nivel**, **temporada** y
**tolerancia histórica**; **traza** (`CandidateTrace`) con `contributions` por candidato;
items ordenados por **fase de sesión**; duplicados documentados excluidos; `planDay` y Hoy
comparten `baselineCheckIn`. Golden e invariantes en
`src/tests/recommendation-invariants.test.ts`.

**Sensibilidad y filtro de dolor (ADR 0035, política v3.2.0):** la **rigidez general** por
encima del umbral prioriza movilidad/estiramiento y la **fatiga** modera desde el nivel 4
(seguridad v1.1.0); las **zonas con dolor** activan un **filtro suave** que excluye ese día los
ejercicios **balísticos/de impacto** (saltos, aterrizajes, cambios de dirección, sprints,
golpeos) que tocan esas zonas, sin excluir la zona. `diffRecommendations`
(`recommendation/diff.ts`, puro) describe los cambios respecto al cálculo anterior (visibles
bajo demanda en Hoy).

## Gamificación (ADR 0041 y 0042)

- `src/domain/gamification` es puro; `gamificationSummary` deriva XP, nivel, racha,
  misiones e insignias de sesiones y prácticas de Calma. El catálogo se inyecta
  (`regionsOf`).
- Solo se guardan decisiones (`GamificationEvent`) tras `GamificationRepository`.
- `useGamification` (`src/hooks`) carga los datos y recoge misiones; Senda y Guarida
  pintan con el kit de `src/components/gamification`.

## Check-in y restricciones (ADR 0024)

- **Check-in de un toque** (`features/today/QuickCheckIn.tsx`, dominio en
  `src/domain/session/quick-checkin.ts`, ADR 0040): tres chips que guardan y uno, la
  molestia, que abre el formulario. Ningún chip borra dolor o detalle ya registrado.
- **Check-in en dos niveles** (`features/today/CheckInForm.tsx`): rápido (dolor, fatiga,
  rigidez, minutos, actividad, zonas con dolor y señales de alarma) y ampliado opcional
  (energía, recuperación, rigidez/agujetas por zona). «Prefiero no responder» omite lo
  ampliado. Se cablean `energy`/`recovery` y `stiffnessByRegion`/`sorenessByRegion`.
- **Restricciones temporales** por zona (`features/profile/RestrictionsSection.tsx`) con
  motivo no clínico, estrategia (`avoid`/`reduce`) y caducidad. Dominio puro en
  `src/domain/profile/restrictions.ts` (`isRestrictionActive`, `activeRestrictions`).
- **Motor**: solo restricciones vigentes; `avoid` excluye la región y `reduce` excluye
  métodos intensos sobre ella. Energía/recuperación bajas (≤ `lowEnergyLevel`/
  `lowRecoveryLevel`) moderan la sesión. Las **zonas con dolor** activan además un **filtro
  suave** que excluye saltos/impactos/cambios de dirección sobre ellas (ADR 0035).
- **Mapa corporal accesible** (`components/ui/BodyMap.tsx`): cuadrícula de botones con
  etiqueta textual (sin imagen), operable por teclado/lector, con lista textual de zonas.

## Multideporte (ADR 0020)

- **Catálogo dirigido por datos** en `src/domain/sports`: `SportProfile` con demandas por
  región/capacidad, acciones, tipos de sesión, señales de carga y reglas previas. Añadir un
  deporte es añadir una entrada a `catalog.ts`; el motor no enumera ids.
- La selección del usuario (`UserSportProfile[]`) combina prioridad, frecuencia, días,
  nivel y tipos de sesión. `combineSportDemands` **fusiona** demandas ponderadas (no
  concatena rutinas) y `sportForActivity` resuelve la próxima sesión por catálogo.
- Las **exclusiones de seguridad** siguen siendo filtros duros; el scoring es una suma
  ponderada configurable (`src/domain/recommendation/weights.ts`).
- **Migración idempotente**: `migrateProfileToMultisport` (esquema **v4**,
  `004_multisport_profile`) conserva `sports`/`weeklySessions` y añade `sportProfiles`.
- Detalle de taxonomía, demandas y planes en [`docs/SPORTS.md`](SPORTS.md).

## Reproductor

Máquina de estados explícita (`PlayerState`) con reducer puro y efectos aislados
(persistencia, háptica, sonido):

```text
idle → preparing → running ⇄ paused → completed | abandoned
```

- Temporizador por timestamps monotónicos.
- Persistir en cambios, pausa y background; restaurar tras cierre.
- Botones grandes, controles de una mano, `aria-live` solo en cambio de ejercicio.
- Confirmar abandono sin bloquear una salida segura.

Implementado en `src/domain/session/player.ts` + `src/features/player` (ADR 0013): máquina
pura con pasos por lado, tiempo por timestamps, auto-avance, pausa/salto/sustitución,
sesión activa persistida en `activeSessions` (esquema v2) restaurable tras cierre o
background, y resumen que guarda un `SessionLog`. Mientras hay sesión activa (en curso o en
pausa) mantiene la pantalla encendida (`useKeepAwake` + `@capacitor-community/keep-awake`).

**Registro de ejecución (ADR 0023):** la máquina acumula `StepRecord[]` (paso →
`completed`/`skipped` + tiempo) y `buildSessionLog` (`src/domain/session/log.ts`, puro)
deriva los items ejecutados (`status`, series/lados/segundos completados). Métricas y carga
reciente usan el volumen realmente completado; un salto no cuenta. Migración Dexie **v6**.

## UI reutilizable

- `src/components/ui` alberga componentes sin lógica de dominio. `NumberInput` es el
  `<input type="number">` controlado de la app: permite **vaciar** el campo para teclear un
  valor nuevo (un `value={numero}` crudo no deja borrar porque `Number('') === 0`) y
  sincroniza el borrador con el valor externo al salir del campo. No crees inputs numéricos
  a mano.

## Tema y estados defensivos (ADR 0025)

- **Tema** `dark`/`light`/`system`: tokens en `src/styles/lliure-theme.css` (`:root.light` y
  `:root[data-theme='light']`). `ThemeProvider` sincroniza con `AppSettings.theme`; el control
  está en Ajustes. Contraste AA verificado por `src/tests/theme-contrast.test.ts`.
- **Estados de carga**: `Skeleton`/`PageSkeleton` (`src/components/ui/Skeleton.tsx`) con
  `role="status"`; las pantallas clave no devuelven `null` mientras cargan.

## Rendimiento y robustez (ADR 0034)

- **Code-splitting por ruta** (`React.lazy` + `Suspense` con `PageSkeleton`): el bundle
  inicial queda por debajo del umbral de 500 kB.
- **Movimiento reducido persistido** (`AppSettings.reducedMotion`, Dexie **v12**): `MotionShell`
  aplica `reducedMotion="always"` además de `prefers-reduced-motion`.
- **Robustez**: sesión activa restaurable (timestamps); test con 1.500 sesiones.

## Analítica local (ADR 0033)

- `AnalyticsProvider` (en `src/app/providers`) expone `{ consent, setConsent, track }` por
  contexto; lee el consentimiento de los ajustes (off por defecto) y persiste eventos
  **saneados** en `analyticsEvents` (esquema Dexie **v11**) tras `AnalyticsRepository`.
- `useAnalytics` devuelve `track` del contexto (no-op sin proveedor). Sin estado de módulo.
- Agregados puros (`summarizeAnalytics`) y **informe de diagnóstico** (`buildDiagnosticReport`)
  sin datos personales; se ven/exportan/borran en `/data`.

## Gestión de datos (ADR 0032)

- **Pantalla** `/data` (enlazada desde Perfil): exportar JSON/CSV, previsualizar e importar
  (reemplazar/fusionar), borrar por categoría, reset total, uso/versión.
- **Export** incluye `reminders`, `customExercises`, `gamification` y `wellnessLogs`;
  `activeSessions`/`activeBreathing`/`activeWellness`/`meta` excluidos. Schema de export
  **v4**; los backups antiguos rellenan con `[]` lo que no tenían.
- **Validación** (`validateImportBundle`) antes de escribir; import en **transacción**
  (`replace` limpia; `merge` es idempotente por id). Tras importar, la pantalla recarga para
  reconciliar recordatorios y sesión activa.

## Respiración integrada (ADR 0031)

- **Sesión restaurable**: `PersistedBreathing` + `ActiveBreathingStore` + tabla
  `activeBreathing` (esquema Dexie **v10**). `useBreathingPlayer` persiste en cambios y en
  `visibilitychange`, restaura al montar y limpia al completar/abandonar. `restore` del
  player acepta un snapshot estructural (sirve para sesión y respiración).
- **Aviso de parada** durante la sesión; **animación opcional** (el orbe respeta reduced
  motion y no es necesario para seguir la práctica).

## Adherencia y recordatorios (ADR 0030)

- **Objetivo semanal** (`AppSettings.weeklyGoal`, sesiones o minutos) + dominio puro
  (`src/domain/profile/goals.ts`): `weeklyGoalProgress`, `activityStreak` (compasiva),
  `weeklySummary` (una acción) y `suggestDurationAdjustment`. Migración Dexie **v9**.
- **Recordatorios**: `ReminderSettings` (franja de silencio + categorías desactivadas) en
  `buildReminderNotificationPlans`; `isWithinQuietHours` soporta ventanas que cruzan medianoche.
  El permiso se pide solo al activar; `reconcileReminders` nunca lanza.

## Progreso útil (ADR 0029)

- Métricas puras separadas: **planificado** (`plannedSessionMinutes`/`totalPlannedMinutes`) vs
  **ejecutado** (`sessionMinutes`/`minutesByRegion`/`minutesByMethod`), **tolerancia**
  (`sessionTolerance`), **utilidad** (`postSessionAverages`) y **tendencias de evaluación**.
- `assessmentTrends` agrupa por `protocolId` + `side` + `protocolVersion` (no mezcla versiones).
- `progressInsights` genera observaciones **descriptivas** con los `data` que las justifican.
- Tendencias y progresión resuelven también ejercicios propios con `useExerciseCatalog()`;
  un id borrado se ignora sin romper la pantalla.
- El gráfico de check-ins usa ventanas 7/30/90/todo con **agregación semanal**; el historial
  de sesiones **pagina**. La UI de Progreso ofrece una CTA de **evaluación inicial**.

## Programas de varias semanas (ADR 0028)

- **Contenido** (`src/content/programs`): `TrainingProgram` con bloques que referencian
  rutinas por id, elegibilidad (deporte/equipo/objetivo), reglas de progresión y medidas de
  resultado. Validados en build.
- **Dominio puro** (`src/domain/program`): `programProgress`, `programNextStep`,
  `programSessionsDone`, `suggestProgramProgression`, `isProgramEligible`. El progreso se
  recalcula desde las **sesiones realizadas** (no el calendario).
- **Persistencia**: `ProgramEnrollment` en la tabla `programs` (esquema Dexie **v8**) tras el
  puerto `ProgramRepository`; incluido en export/import.
- **UI**: pestaña Programas de Explorar (`/explore?tab=programs`) con inscripción, semana/foco/siguiente paso,
  pausar/reanudar y salir sin perder rutinas ni historial.

## Biblioteca y rutinas

- Biblioteca (`/exercises`, `/exercises/:slug`) con búsqueda/filtros y detalle; favoritos
  vía `FavoriteRepository` (`useFavorites`).
- Rutinas (`/routines`, `/routines/:id`) = plantillas (contenido) + propias
  (`CustomRoutine` en Dexie). Constructor en `/routines/new` y `/routines/:id/edit`.
- La ejecución de cualquier fuente (Hoy, ejercicio, rutina) pasa por
  `useStartSession()`/`buildPlayerPlan`; la duración, por `estimateRoutineMinutes`; y el
  formato de dosis, por `formatPrescription`. No dupliques esa lógica (ADR 0014).
- En los **resúmenes de rutina** (Hoy y `/routines/:id`) cada ejercicio es pulsable y abre
  `ExerciseInstructionsDialog` (HeroUI `Modal` controlado con `useOverlayState`) con las
  instrucciones; el contenido se comparte con la ficha en `ExerciseInstructions`
  (`components/ui/`).
- **Confirmaciones destructivas**: toda acción destructiva pasa por `ConfirmActionDialog`
  (`components/ui/`, HeroUI `AlertDialog` con `placement="center"`). Recibe título, mensaje
  y etiquetas por contexto, bloquea el doble envío y se muestra en portal por encima de
  cualquier panel; en la rutina propia el menú lateral se cierra antes de abrirlo. Usa
  `status="danger"` para borrados y `status="warning"` para salir de una sesión con progreso
  parcial.

## Ejercicios propios y «Tus rutinas» (ADR 0038)

- **Datos de usuario**: `CustomExercise = Exercise + createdAt/updatedAt` en la tabla
  `customExercises` (Dexie **v13**) tras `ExerciseRepository` (`listCustom`, `getCustomById`,
  `saveCustom`, `deleteCustom`, `clearCustom`). `list()`/`getById()` siguen devolviendo solo
  fábrica.
- **Catálogo combinado**: `ExerciseCatalogProvider` + `useExerciseCatalog()` exponen
  `exercises`, `byId`, `custom`, `isCustom`, `loading` y `reload`. Biblioteca, ficha,
  constructor, detalle de rutina, reproductor y Progreso resuelven por ese hook; las
  pantallas nuevas no deben volver a `exercisesById`.
- **Nunca recomendados**: Hoy y `planDay` reciben únicamente `exercises` de `@/content`.
  La UI avisa de que son propios y no revisados. Formulario en `/exercises/new` y
  `/exercises/:slug/edit`; el constructor abre el mismo formulario en modal sin perder el
  borrador.
- **Idiomas**: pestañas es/ca/en (`LanguageTabs`, adaptado de SnapQr); español obligatorio,
  ca/en opcionales con caída a `es`.
- **Borrado atómico**: quita el ejercicio de rutinas propias y favoritos en una transacción;
  no reescribe sesiones. Las rutinas vacías se conservan, no se pueden empezar y no salen en
  Hoy.
- **«Tus rutinas»**: hasta cuatro favoritos de tipo rutina en Hoy, con enlace a ficha y
  botón secundario para empezar; sin favoritos resolubles no se renderiza.

## Progreso

- Métricas **puras y derivadas** en `src/domain/progress/metrics.ts` (adherencia semanal,
  minutos por región/método, tendencias de evaluaciones, seguimiento 24 h, medias post).
- **No se persisten métricas derivadas**: se calculan en render desde los datos crudos, de
  modo que editar/borrar recalcula (ADR 0015).
- La UI (`src/features/progress`) carga/registra/borra evaluaciones, borra sesiones y
  guarda `followUp24h` en el `SessionLog`. `nowIso()` (`src/lib/time.ts`) evita llamar a
  `Date` en render.

## Respiración guiada (ADR 0022)

- Dominio propio en `src/domain/breathing`: presets fijos (con claves i18n),
  motor de secuencias por fases (`buildBreathingSteps`) y agregación diaria pura
  (`breathingMinutesByDay`, `breathingSeries`, `breathingWindow`).
- **Reutiliza el reproductor** (`session/player.ts`, tiempos por timestamps): las
  fases son `BreathingStep`, compatible con `PlayerStep`. La UI reutiliza
  `PlayerTimer`, `PlayerControls`, `useKeepAwake`, háptica/sonido y añade
  `BreathingOrb` (reduced motion).
- Persistencia en el esquema **v5** (`005_breathing`: `breathingPresets`,
  `breathingSessions`) tras el puerto `BreathingRepository`; export **v2**
  compatible con `normalizeImportBundle` (arrays nuevos con defaults).
- Personalizada con límites conservadores (fases 1–60 s, retenciones 0–60 s,
  ciclo ≤ 120 s, ciclos 1–120) y presets guardables.
- La gráfica (`DailyBars`) permite rangos 7/30/90/histórico y navegación por
  ventanas hacia atrás y hacia delante; empty state por ventana.

## Recordatorios

- Puerto `NotificationScheduler` + adaptador `@capacitor/local-notifications` (nativo);
  en web, no-op seguro (ADR 0016).
- Planificación pura en `src/domain/profile/reminders.ts`; `reconcileReminders` cancela y
  reprograma, y **nunca lanza** (rechazar permiso no rompe). El permiso se pide solo al
  activar, nunca al arrancar.
- Persistencia en la tabla `reminders` (esquema **v3**, migración `003_reminders`).

## Nativo (Android, ADR 0017)

- `NativeShell` (en `src/app/providers`) fija al arrancar: oculta splash, barra de estado
  oscura (`Style.Dark`, fondo `#0b0d12`) y botón atrás (`@capacitor/app`). Solo actúa en
  nativo.
- Háptica con `@capacitor/haptics` en nativo y `navigator.vibrate` en web.
- **Pantalla encendida** durante el entreno con `@capacitor-community/keep-awake`
  (`FLAG_KEEP_SCREEN_ON` en Android, Screen Wake Lock API en web), liberada al terminar.
- `minSdk 24`, `targetSdk`/`compileSdk 36`; offline por diseño (bundle + IndexedDB).
- **Gradle exige JDK 21** (toolchain de Capacitor 8): ver `docs/RELEASE_ANDROID.md`.
- Icono/splash personalizados y keystore de release: pendientes.

## Contenido

Pipeline `validate → build`. El contenido declarativo vive en `src/content/**` y se
valida con `validateContent(manifest)` antes de empaquetar (ADR 0009). Además (ADR 0026):

- **Duplicados documentados** con `Exercise.duplicateOf` (id canónico): la biblioteca los oculta,
  pero siguen resolviéndose por id/slug. El validador comprueba que resuelvan y no formen ciclos.
- **Validadores de grafo**: `duplicate-exercise`, `relation-cycle`, `alias-collision`,
  `duplicate-self`, `unknown-duplicate-ref`.
- **Documentación autogenerada**: `docs/CATALOG.md` vía `bun run content:docs`
  (`src/content/catalog-doc.ts`); un test (`catalog-doc.test.ts`) falla si deriva.

Reglas del contenido:

- `LocalizedText` / `LocalizedList`: `es` obligatorio, `ca`/`en` opcionales con fallback.
- Relaciones por **id** (`regressions`/`progressions`, items de rutina) en lugar de texto
  duplicado; bloques genéricos de calentamiento como items `label`.
- El validador comprueba ids/slugs, referencias, prescripciones, duración, textos en `es`
  y fuentes. El contenido inválido rompe el build.
- Guía para editar contenido: `docs/CONTENT_GUIDE.md`.
