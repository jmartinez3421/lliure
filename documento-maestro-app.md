# Documento maestro de contexto — Lliure

> **Propósito.** Radiografía funcional, técnica y de datos de la app **Lliure** tal como
> está implementada hoy. Sirve como base para una segunda fase de investigación y mejora
> profunda (tendencias, papers, métodos de entrenamiento, UX, arquitectura).
>
> **Método.** Todo lo afirmado se ha verificado leyendo el código real del repositorio
> (`src/**`, `scripts/**`, `docs/**`, `package.json`, `vite.config.ts`). Cuando algo no
> puede verificarse se marca explícitamente. Se distingue siempre entre:
> **Estado actual** (lo que el código hace), **Observación** (lo que se deduce de leerlo)
> e **Hipótesis** (interpretación no confirmada).
>
> **Versión analizada:** `package.json` v1.0.0 · contenido `v1.2.0` · esquema Dexie `v5`.
> Fecha del análisis: 2026-10-10.
>
> **Verificación de base:** `bun run content:validate` → *"Contenido v1.2.0: 94 ejercicios,
> 40 rutinas, 11 evaluaciones. 0 errores, 0 avisos."*
>
> **Nota (Fase 0, 2026-10-10):** este documento es la instantánea de la auditoría inicial.
> Las cifras de cobertura y de nº de tests se corrigieron y se mantienen actualizadas en
> [`docs/BASELINE.md`](docs/BASELINE.md).

---

## 0. Cómo leer este documento

Estados usados en las tablas de inventario:

| Estado | Significado |
| --- | --- |
| **Implementado** | Existe y está cableado a UI/persistencia y con tests. |
| **Parcial** | Existe pero le falta una pieza (UI, persistencia, caso de uso o tests). |
| **Placeholder** | Código presente pero no usado / no conectado. |
| **Pendiente** | No existe. |
| **No verificable** | No puede comprobarse solo con el código. |

Aviso de nomenclatura: `AGENTS.md` y el `CHANGELOG` de 1.0.0 citan cifras **desactualizadas**
(«40 ejercicios, 13 rutinas, 9 evaluaciones»). La cifra real del catálogo es
**94 / 40 / 11** (verificado con el validador). Esa deriva de documentación es en sí misma
deuda técnica (ver §19).

---

# 1. Resumen ejecutivo

## 1.1 Qué tipo de aplicación es

**Lliure** es una aplicación **móvil-first, offline-first y local-first** de movilidad,
calentamiento y trabajo complementario para practicantes de muchos deportes (fuerza,
resistencia, equipo, raqueta, combate, montaña, escalada, gimnasia, agua, nieve, etc.).
Es una **SPA React 19 + Vite 8 + TypeScript estricto**, empaquetada para **Android con
Capacitor 8**. No tiene backend, cuentas, sincronización, IA, pagos ni red: todo el estado
de usuario vive en **IndexedDB (Dexie)** y todo el contenido es estático del bundle.

Es explícitamente **educativa y no diagnóstica** (`README.md`, `docs/AUDIT.md`, copy del
validador). No prescribe diagnóstico, rehabilitación ni garantías de prevención.

## 1.2 Qué problema intenta resolver

Ayudar a un deportista a decidir, cada día, **qué rutina de movilidad/estiramiento hacer**,
**cuándo** (mañana / pre-entreno / post / noche / dedicado), **con qué dosis** y **por qué**,
adaptándose a:
- el deporte o deportes que practica (demandas por región/capacidad),
- su **readiness** del día (check-in de dolor, fatiga, rigidez, agujetas, banderas rojas),
- la **próxima actividad** (inminente o no),
- la **carga reciente** (últimas 48 h),
- el **tiempo disponible** y el **equipo** del que dispone,
- sus **zonas sensibles** y **restricciones**.

## 1.3 Qué hace hoy realmente

- **Onboarding** de 9 pasos (editable y prefillable) que produce perfil multideporte,
  horario semanal y plan inicial.
- **Hoy** (home): saludo, anillo de adherencia semanal, check-in diario persistido y
  **recomendación generada al vuelo** por un motor determinista y explicable.
- **Reproductor** de sesión completo (máquina de estados por timestamps, lados, descansos,
  sustitución, pausa/salto, restauración tras cierre/background, resumen con `SessionLog`).
- **Biblioteca** de 94 ejercicios con búsqueda/filtros, detalle, favoritos y recursos externos.
- **Rutinas**: 40 plantillas + rutinas propias con constructor y ejecución.
- **Respiración guiada**: 3 presets fijos + personalizable, reutilizando el reproductor,
  con presets guardables y gráfica de evolución por ventanas.
- **Progreso**: adherencia, volumen por región/método, tendencias de check-ins y
  evaluaciones, seguimiento 24 h, sugerencia de progresión.
- **Recordatorios locales** (Android) con permiso solicitado solo al activar.
- **Ajustes** de perfil: idioma, háptica, sonido, voz, descanso entre series, consentimiento
  de analítica local (opt-in, off por defecto).
- **Persistencia local** Dexie con esquema forward-only v5, migraciones idempotentes y
  **export/import JSON** (servicio implementado; **sin UI**, ver §19).

## 1.4 Nivel de madurez aparente

**MVP+ funcionalmente completo y bien estructurado, en fase de endurecimiento.** La base de
ingeniería es sólida: dominio puro y testeado, capas con reglas de dependencia explícitas,
contenido validado en build, TS `strict` sin `any`, i18n trilingüe tipada, accesibilidad con
axe, 38 ficheros de test y cobertura ~86 % en dominio/aplicación.

Madurez **desigual por área**: el **motor de recomendación** y el **modelo de datos** están
muy trabajados; la **capa de producto/UI** tiene huecos (sin gestión de datos, sin vista de
analítica, sin UI de restricciones, sin tema claro real, sin multimedia de ejercicios) y el
**contenido** es amplio pero **sin ningún asset visual** (todos los `media` vacíos).

## 1.5 Módulos principales

`onboarding` · `today` (check-in + recomendador) · `player` · `exercises` (biblioteca) ·
`routines` (plantillas + propias) · `breathing` · `progress` · `profile` (ajustes +
recordatorios).

## 1.6 Fortalezas visibles

1. **Dominio puro y aislado** (sin React/HeroUI/Capacitor/persistencia), con reglas de
   dependencia documentadas y respetadas en la práctica.
2. **Motor de recomendación determinista, inyectable y explicable** (motivos/exclusiones
   como claves i18n), con catálogo de deportes **dirigido por datos** (añadir un deporte no
   toca el motor).
3. **Contenido validado en build** (`content:validate`) con reglas editoriales duras
   (lenguaje prohibido, traducciones obligatorias, referencias por id).
4. **Persistencia tras puertos** con adaptador Dexie sustituible, migraciones idempotentes y
   export/import versionado.
5. **Reproductor robusto** por timestamps (sobrevive a timers estrangulados en background)
   y sesión activa restaurable.
6. **i18n es/ca/en** con locales tipados contra `en` (una clave que falte rompe `tsc`).
7. **Calidad**: `strict`, sin `any`/`@ts-ignore` en `src` (verificado por grep), axe en
   pantallas clave, cobertura medida.

## 1.7 Limitaciones visibles

1. **Sin ningún asset multimedia de ejercicio**: los 94 `media: []`. Solo 21 ejercicios
   tienen enlaces externos.
2. **Sin UI de gestión de datos**: export/import existe pero no se puede usar desde la app.
3. **Sin UI de analítica** (los eventos locales no se visualizan) y **sin UI de restricciones**
   (el repositorio se lee pero nada lo escribe).
4. **Tema claro/`system` no operativo**: se persiste `theme` pero no hay control en UI; la
   marca es dark-only.
5. **Deriva de documentación** (AGENTS/CHANGELOG vs catálogo real) y **campos de dominio
   sin uso** (p. ej. `preferredGoal`, `moment` en el motor; `energy`/`recovery`/readiness
   regional que el check-in no recoge).
6. **Contenido solapado** (varias parejas casi-duplicadas de ejercicios) y **cifras no
   auditadas contra evidencia** (los pesos del catálogo deportivo son editoriales).

---

# 2. Alcance actual del producto

## 2.1 Objetivo principal

Generar y guiar **sesiones de movilidad/estiramiento personalizadas y seguras** para
múltiples deportes, offline, en el móvil, con explicabilidad y autoregulación.

## 2.2 Usuario objetivo inferido

**Observación** (deducida de onboarding, contenido y copy): persona que entrena
habitualmente (uno o varios deportes), con cierto conocimiento del entrenamiento (habla de
RAMP, excéntricos, overhead, readiness), que quiere preparar/recuperar sin pensar y sin
gimnasio obligatorio. No es un paciente en rehabilitación (la app se declara no clínica) ni
un principiante absoluto sin contexto.

## 2.3 Casos de uso principales

- Configurar mis deportes, días y preferencias (onboarding).
- Hacer un check-in rápido (<20 s) y recibir una rutina del día con motivo.
- Ejecutar la rutina recomendada de principio a fin.
- Buscar un ejercicio concreto y practicarlo suelto.
- Guardar/crear una rutina propia y ejecutarla.
- Ver progreso: adherencia, tendencias, evaluaciones.
- Respirar guiado (relajación / pre-sueño / box).

## 2.4 Casos de uso secundarios

- Favoritos de ejercicios y rutinas.
- Evaluaciones funcionales con tendencias.
- Seguimiento a 24 h de una sesión.
- Sugerencia de progresión de una variable.
- Recordatorios locales.
- Export/import de datos (servicio; sin UI).

## 2.5 Qué parece core product

Motor de recomendación + check-in + reproductor + catálogo multideporte + planificación
diaria. Es donde vive la propuesta de valor y donde está la mayor inversión de ingeniería.

## 2.6 Qué parece accesorio

Respiración guiada (dominio independiente, «extra» bien hecho), evaluaciones, progresión
sugerida, recordatorios, favoritos.

## 2.7 Qué no parece resuelto todavía

- Multimedia/visualización de ejercicios (SVG/imagen/vídeo).
- Gestión de datos (export/import UI, borrado total, ajustes avanzados).
- Observabilidad/analítica visible.
- Edición rica del perfil multideporte fuera del onboarding.
- UI de restricciones por región.
- Tema claro / sistema.
- E2E y pruebas en dispositivo/emulador (documentado como pendiente en `docs/TESTING.md`).

## 2.8 Supuestos de producto observados en el código

- **Un solo usuario** local (los repositorios usan `id: 'app'`/`'active'`/primera fila).
- **Sin backend**: analítica local opt-in, no-op web de notificaciones.
- **Android es el único destino nativo**; iOS fuera.
- **Contenido trilingüe obligatorio** (es/ca/en).
- **Los pesos deportivos son prioridades editoriales**, no probabilidades de lesión
  (comentado en `src/domain/sports/catalog.ts`).
- **Las métricas derivadas no se persisten**; se recalculan (ADR 0015).
- **`localStorage` prohibido** para sesiones/evaluaciones; solo se usa para el idioma
  (`lliure.lang`) y como caché de detección de i18next.

---

# 3. Inventario funcional global

| Módulo | Qué hace | Estado | Pantallas relacionadas | Datos implicados | Observaciones |
| --- | --- | --- | --- | --- | --- |
| Onboarding | Wizard 9 pasos → perfil + plan + ajustes | Implementado | `/onboarding` | `UserProfile`, `UserSportProfile[]`, `WeeklyPlan`, `AppSettings` | Editable y prefillable; lógica pura en `model.ts` |
| Perfil / Ajustes | Ver/editar perfil, idioma, háptica/sonido/voz, set-rest, analítica | Implementado | `/profile` | `UserProfile`, `AppSettings` | Tema sin control; analítica sin vista |
| Selección de deportes | Catálogo de 36 deportes con prioridad/nivel/frecuencia/días/temporada | Implementado | `/onboarding` (pasos sports/schedule) | `sportProfiles`, `weeklySchedule` | Sin edición fuera del onboarding |
| Biblioteca de ejercicios | Búsqueda + 8 filtros + detalle + favoritos | Implementado | `/exercises`, `/exercises/:slug` | `exercises` (content), `Favorite` | Sin media; 21 con recursos externos |
| Rutinas predefinidas | 40 plantillas de contenido, ver/ejecutar/favorito | Implementado | `/routines`, `/routines/:id` | `routines` (content), `Favorite` | Plantillas no editables |
| Generación dinámica de rutinas | Motor puro + planificador diario | Implementado | `/today` | `DailyCheckIn`, `SessionLog[]`, `Restriction[]`, catálogo | Determinista, explicable |
| Rutinas propias | Constructor con dosis/duración | Implementado | `/routines/new`, `/routines/:id/edit` | `CustomRoutine` | Nombre solo `es` |
| Reproductor / Sesión activa | Máquina de estados, timer, lados, descansos, sustitución, restauración | Implementado | `/player` | `SessionLog`, `ActiveSessionRecord` | Timestamps monotónicos |
| Historial | Lista de sesiones + borrado | Implementado | `/progress` | `SessionLog[]` | — |
| Favoritos | Marcar ejercicios/rutinas | Implementado | `/exercises`, `/routines` | `Favorite` | — |
| Respiración guiada | 3 presets + custom, presets guardables, evolución | Implementado | `/breathe`, `/breathe/session` | `breathingPresets`, `breathingSessions` | Reutiliza el reproductor |
| Progreso / métricas | Adherencia, volumen, tendencias, evaluaciones, follow-up, progresión | Implementado | `/progress` | `SessionLog`, `DailyCheckIn`, `AssessmentResult` | Métricas puras derivadas |
| Persistencia local | Dexie v5 tras puertos | Implementado | transversal | 14 tablas | Tolerante a ausencia de IndexedDB |
| Export/Import | Servicio JSON con backup | **Parcial** | — (sin UI) | todas las tablas | `ExportImportService` sin pantalla |
| Notificaciones / Recordatorios | Locales Android, permiso al activar | Implementado | `/profile` | `Reminder` | Web = no-op |
| Analítica | Eventos locales tipados, opt-in | **Parcial** | — (sin UI) | `AnalyticsEvent` (en memoria) | No persiste ni se visualiza |
| Evaluaciones/tests funcionales | 11 protocolos, registrar/borrar/tendencias | Implementado | `/progress` | `AssessmentResult` | — |
| Tema | dark-only efectivo | **Parcial** | — | `AppSettings.theme` | `useAppTheme` sin consumidores |
| Restricciones por región | Filtro duro del motor | **Parcial** | — (sin UI) | `Restriction` | Se lee en Hoy; nada lo crea |
| Multimedia de ejercicios | — | **Pendiente** | — | `Exercise.media` | 0 assets |
| Gestión de datos | — | **Pendiente** | — | — | Sin borrado total ni export UI |

---

# 4. Mapa de navegación

## 4.1 Tabla resumen de pantallas

| Pantalla | Ruta/ID | Objetivo | Acciones principales | Datos mostrados | Estado |
| --- | --- | --- | --- | --- | --- |
| Hoy | `/today` | Dashboard + recomendación + check-in | Start recomendación, check-in, editar, ir a onboarding | adherencia, actividades del día, recomendación | Implementado |
| Rutinas | `/routines` | Listar propias + plantillas | nueva, abrir, favorito | `CustomRoutine[]`, `routines` | Implementado |
| Detalle rutina | `/routines/:id` | Ver/ejecutar/editar/borrar | ejecutar, editar, borrar, favorito | items, duración, regiones | Implementado |
| Constructor | `/routines/new`, `/routines/:id/edit` | Crear/editar rutina propia | añadir/quitar/reordenar/dosis, guardar | ejercicios, duración | Implementado |
| Biblioteca | `/exercises` | Buscar/filtrar ejercicios | búsqueda, 8 filtros, favorito, abrir | 94 ejercicios | Implementado |
| Detalle ejercicio | `/exercises/:slug` | Ver ficha y practicar | practicar, favorito, relacionados, recursos | instrucciones, cues, errores, dosis | Implementado |
| Respirar | `/breathe` | Elegir modo y ver evolución | preset/custom, ciclos, start, presets guardables | presets, sesiones | Implementado |
| Sesión respiración | `/breathe/session` | Sesión guiada | play/pausa/skip/abandonar | fases, orbe, tiempo | Implementado |
| Progreso | `/progress` | Métricas y registros | borrar sesión, evaluar, follow-up | adherencia, volumen, tendencias | Implementado |
| Perfil | `/profile` | Ver/editar perfil y ajustes | editar, idioma, toggles, set-rest, recordatorios | perfil, ajustes | Implementado |
| Onboarding | `/onboarding` | Wizard de configuración | 9 pasos | draft | Implementado |
| Reproductor | `/player` | Ejecutar sesión | play/pausa/prev/skip/finish/abandon/substitute | paso actual, progreso | Implementado |
| 404 | `*` | No encontrado | ir a Hoy | — | Implementado |

Notas de navegación verificadas:
- El **índice `/` redirige a `/today`** (`routes.tsx`).
- **No hay guardas de ruta**: el gating por onboarding se hace *dentro* de `TodayPage` y
  `ProfilePage` comprobando la presencia de perfil.
- `/onboarding`, `/player` y `/breathe/session` son **full-screen** (sin `BottomNav`).
- `BottomNav` tiene **6 pestañas**: Hoy, Rutinas, Ejercicios, Respirar, Progreso, Perfil.

## 4.2 Subsecciones por pantalla

### 4.2.1 `/today` — `TodayPage` (`src/features/today/TodayPage.tsx`)
- **Objetivo:** dashboard diario. Saludo según hora, fecha localizada, chips de actividades
  del día, anillo de adherencia semanal (`ProgressRing`), botón «Empezar» con minutos,
  `RecommendationView` y `CheckInSummary`/`CheckInForm`.
- **Consume:** `sessions.list`, `checkIns.list`, `restrictions.list`, `profile.getWeeklyPlan('plan-<lunes>')`,
  `useProfile`, `useStartSession`, `weeklyAdherence`, `generateRecommendation`, `checkInForDay`,
  `sportNameKey`, `weekStartOf`.
- **Modifica:** `checkIns.save`.
- **Vacío/condicional:** devuelve `null` hasta `profileLoaded && dataLoaded`; si no hay perfil,
  tarjeta con CTA a `/onboarding`.
- **Lógica especial:** construye un **check-in efectivo** (`buildEffectiveCheckIn`): si no hay
  check-in del día, usa uno base (`id='home-baseline'`) con la primera actividad y minutos
  preferidos; en día de descanso antepone objetivos `recovery`/`general-mobility`.
- **Gap:** no ofrece forma de crear **restricciones** aunque las lee.

### 4.2.2 `/routines` — `RoutinesPage`
- Lista «Mis rutinas» (`routines.listCustom`) + plantillas de contenido; estrella de favorito;
  enlace «Nueva». Estado vacío `routines.emptyMine`. Plantillas siempre visibles.

### 4.2.3 `/routines/:id` — `RoutineDetailPage`
- Resuelve **rutina propia por id** o **plantilla por id/slug**. Muestra duración
  (`estimateRoutineMinutes`), regiones (plantillas), items (`formatPrescription`).
- Acciones: ejecutar (`startSession`), editar (solo propias), borrar con confirmación inline,
  favorito. Not-found → enlace a `/routines`.

### 4.2.4 `/routines/new` y `/routines/:id/edit` — `RoutineBuilderPage`
- Nombre, búsqueda/añadir ejercicios, reordenar, dosis por item (sets/valor/unidad/perSide),
  duración estimada, guardar. Validación: nombre e items no vacíos. Persiste `CustomRoutine`
  con `name: { es }` (**Observación: no trilingüe**, a diferencia del contenido).

### 4.2.5 `/exercises` — `ExercisesPage`
- Búsqueda + filtros por región, deporte, método, capacidad, acción, fase, impacto, equipo;
  limpiar filtros; favorito; abrir detalle. Muestra `library.disclaimer`. Opciones derivadas
  de los datos con `unique(flatMap(...))`.

### 4.2.6 `/exercises/:slug` — `ExerciseDetailPage`
- Ficha completa: resumen, chips región/método, instrucciones, cues, errores comunes,
  señales de parada, dosis + practicar, relacionados (regresiones/progresiones/alternativas),
  recursos externos, evidencia, disclaimer. Practicar lanza un plan de un solo item.

### 4.2.7 `/breathe` — `BreathingPage`
- `BreathingPresetSelector` (3 fijos + custom), stepper de ciclos + Start en cada fijo,
  `BreathingCustomForm` (patrón + ciclos + nombre, validación, guardar/usar/borrar presets),
  `BreathingEvolution` (rango 7/30/90/all + navegación de ventanas + empty state).

### 4.2.8 `/breathe/session` — `BreathingSessionPage`
- Sesión guiada full-screen: badge de fase, `BreathingOrb`, `PlayerTimer`, contadores de
  ciclo/tiempo, progreso, `PlayerControls`, confirmación de abandono, estados completado y
  abandonado. **No** persiste sesión activa (solo log al terminar/abandonar).

### 4.2.9 `/progress` — `ProgressPage`
- Anillo de adherencia + stats; `TrendsSection` (check-in/región/método), `BreathingEvolution`,
  `ProgressionSection`, `AssessmentSection`, `FollowUpSection`, historial de sesiones con
  borrado. Devuelve `null` hasta cargar; `progress.disclaimer`.

### 4.2.10 `/profile` — `ProfilePage`
- `ProfileSummary` (deportes/objetivos/días/minutos), botón Editar → `/onboarding`;
  `SettingsSection` (idioma, háptica, sonido, voz, consentimiento analítica);
  `SetRestSection` (5/10/15/20 s); `RemindersSection`. Vacío: `profileDetails.empty` + CTA.

### 4.2.11 `/onboarding` — `OnboardingPage`
- Wizard de 9 pasos (`welcome, sports, schedule, goals, equipment, sensitive, preferences,
  assessment, plan`). `LanguageSwitcher`, navegación atrás/siguiente/fin. Al terminar:
  `profile.save`, `profile.saveWeeklyPlan`, `settings.save` y `navigate('/today')`.
  Analítica `onboarding_completed`.

### 4.2.12 `/player` — `PlayerPage`
- Reproductor full-screen: barra de progreso, paso actual (ejercicio/label/descanso), timer
  circular, instrucciones expandibles, controles, confirmación de abandono, resumen
  (`SessionSummary` con ratings). Estados: `idle` (sin sesión), running/paused, completed,
  abandoned.

### 4.2.13 `*` — `NotFoundPage`
- 404 con enlace a `/today`.

---

# 5. Funcionalidades por pantalla

## 5.1 Hoy (`TodayPage` + `CheckInForm` + `CheckInSummary` + `RecommendationView`)

**Qué puede hacer el usuario**
- Ver su día (saludo, fecha, actividades, adherencia semanal).
- Ver la recomendación y por qué (toggle «¿Por qué?» con motivos y exclusiones).
- Empezar la rutina principal o una alternativa.
- Rellenar el check-in (o editarlo): dolor/fatiga/rigidez (1–5), minutos disponibles,
  próxima actividad + minutos hasta ella, regiones con dolor, regiones con agujetas,
  banderas rojas.
- Ver resumen del check-in con medidores, sparkline de 7 días, chips de región y actividad.

**Componentes interactivos:** `Button`, `LevelSlider` (rango), `NumberInput` (minutos,
startsIn), `Select` (actividad), `Chip` (regiones/banderas), toggle «por qué».

**Reglas condicionales**
- Check-in efectivo sintético si no hay uno real; la próxima actividad se toma de la agenda.
- En descanso se anteponen objetivos de recuperación.
- `startsIn` solo se pide si la actividad ≠ descanso.

**Validaciones:** minutos entre 5 y 90 en el formulario; el motor tiene su propio mínimo
(4 min) para generar rutina.

**Side effects:** `checkIns.save`; `track('duration_chosen')` al enviar el check-in;
`track('reason_opened')` al abrir «por qué»; navegación a `/player` al empezar.

**Datos persistidos:** `DailyCheckIn`.

**Gaps/comportamientos raros**
- **No** se recogen `energy`, `recovery`, `stiffnessByRegion`, `sorenessByRegion` en el
  formulario, aunque el dominio (`context.ts`) los lee → la readiness regional solo se
  materializa vía `domsRegions`/`painRegions`.
- No hay UI para crear `Restriction`, pero el motor las usa.
- El check-in base (`home-baseline`) **no se persiste**; es un artefacto de render.

## 5.2 Biblioteca (`ExercisesPage` / `ExerciseDetailPage`)

**Usuario:** buscar, filtrar (región/deporte/método/capacidad/acción/fase/impacto/equipo),
marcar favorito, abrir detalle, practicar un ejercicio, ver regresiones/progresiones/
alternativas, abrir recursos externos.

**Reglas:** botón «Limpiar» solo si hay filtro activo; opciones de filtro derivadas de los
datos; `slug` desconocido → not-found.

**Side effects:** favoritos (`useFavorites.toggle`); navegación a `/player` al practicar.

**Gap:** `alternatives` **nunca se rellena** en el contenido (aunque el tipo lo permite y la
UI lo muestra si existe). Sin multimedia.

## 5.3 Rutinas (lista/detalle/constructor)

**Usuario:** ver propias y plantillas, crear/editar/borrar propias, ejecutar cualquiera,
favoritear.

**Reglas:** solo las propias se editan/borran; borrado con confirmación inline; constructor
valida nombre e items.

**Side effects:** `routines.saveCustom`/`deleteCustom`; `startSession`; favoritos.

**Observación:** el nombre de rutina propia solo tiene `es` (no pasa por i18n trilingüe).

## 5.4 Reproductor (`PlayerPage` + `usePlayer`)

**Usuario:** play/pausa, anterior, saltar, terminar, abandonar (con confirmación),
sustituir por regresión, ver más/menos instrucciones, valorar al final (rigidez/dolor/
utilidad 0–10).

**Reglas:** un paso por serie y lado; descansos configurables entre series/ejercicios (no
tras el último); auto-avance por timeout; `substitute` cambia al **primer** `regression` del
ejercicio actual; restaura sesión activa al montar.

**Side effects:** persiste `activeSession` en cada cambio y en `visibilitychange`;
al completar guarda `SessionLog` y limpia la sesión activa; háptica/sonido al cambiar de paso
(según ajustes, on por defecto); keep-awake mientras corre o está en pausa; analítica
`routine_started/completed/abandoned`, `exercise_substituted`, `usefulness_rated`.

**Gaps:** `source` de `routine_started` es `'routine'` si hay `templateId`, si no `'today'`;
los valores `'library'`/`'exercise'` del tipo **no se emiten nunca** (Observación).

## 5.5 Respiración (`BreathingPage` + `BreathingSessionPage`)

**Usuario:** elegir preset fijo (box/478/relax) o custom; ajustar ciclos; guardar/cargar/
borrar presets propios; ejecutar sesión; ver evolución por ventanas.

**Reglas/límites:** fases 1–60 s, retenciones 0–60 s, ciclo ≤ 120 s, ciclos 1–120;
fases de 0 s se omiten; no se guarda log si < 3 s.

**Side effects:** `breathing.saveSession` (completa y parcial); presets; keep-awake;
háptica/sonido por fase. **No** persiste sesión activa.

## 5.6 Progreso (`ProgressPage` + secciones)

**Usuario:** ver adherencia semanal, tendencias (check-in/región/método), evolución de
respiración, sugerencia de progresión, registrar/borrar evaluaciones, registrar seguimiento
24 h, borrar sesiones.

**Reglas:** follow-up pendiente si `completedAt` hace 24 h–7 días y sin `followUp24h`;
progresión elige una sola variable según cumplimiento/RPE/respuesta.

**Side effects:** `sessions.remove`, `assessments.save/remove`, `sessions.save` (follow-up);
`onChanged()` recalcula.

## 5.7 Perfil / Ajustes / Recordatorios

**Usuario:** ver resumen, editar (→ onboarding), cambiar idioma, toggles háptica/sonido/voz,
consentimiento de analítica, descanso entre series, gestionar recordatorios (tipo, hora,
días, activar, borrar).

**Reglas:** permiso de notificaciones solo al activar; web no soporta → aviso.

**Side effects:** `settings.save`, `profile.save`, `setAnalyticsConsent`, `reconcileReminders`.

**Gap:** el cambio de idioma se aplica por i18next y se cachea en `localStorage`; **no se
sincroniza con `AppSettings.locale`** de forma explícita en esta pantalla (el perfil guarda
`locale` en onboarding).

## 5.8 Onboarding

**Usuario:** aceptar propósito, elegir deportes (+frecuencia, prioridad, nivel, temporada,
lado, próxima sesión), organizar la semana, objetivos, equipo, zonas sensibles, preferencias
(duración, set-rest), evaluación (skip/later), ver plan.

**Reglas por paso:** welcome exige aceptar; sports exige ≥1 deporte con frecuencia ≥1;
schedule exige ≥1 día activo; goals exige ≥1; preferences limita 5–60 min; el resto libres.

**Side effects:** guarda perfil/plan/ajustes; `track('onboarding_completed')`.

**Gap:** la evaluación solo ofrece «skip»/«later» (nunca se realiza dentro del onboarding).

---

# 6. Flujos de usuario principales

### 6.1 Primera apertura
1. `main.tsx` monta `App` → `AppProviders` (ErrorBoundary → I18next → Persistence → Theme →
   MotionConfig → LanguageSync → NativeShell).
2. `PersistenceProvider` abre Dexie y ejecuta `initializePersistence` (idempotente).
3. Router → `/` → redirige a `/today`.
4. `TodayPage` carga perfil: si no hay → tarjeta «configura tu perfil» con CTA a `/onboarding`.
- **Datos:** lectura `profiles`. **Riesgo:** sin IndexedDB, `status='unavailable'` y la app
  degrada (perfil `undefined`).

### 6.2 Onboarding
1. `OnboardingPage` carga perfil existente (o draft vacío).
2. Avanza por 9 pasos con validación por paso.
3. Al terminar: `buildProfile`/`buildInitialPlan`/`buildSettings` → guarda y navega a `/today`.
- **Lecturas/escrituras:** `profile.get` → `profile.save`, `profile.saveWeeklyPlan`, `settings.save`.
- **Riesgos:** si no hay persistencia, se guarda en memoria del draft y se pierde al recargar.

### 6.3 Selección/edición de deportes
- Solo en onboarding. `setSportEnabled` asigna frecuencia por defecto 3 y prioridad
  `primary` al primero. `setSportDetail` edita nivel/prioridad/temporada/lado/next.
- `buildUserSportProfiles` deriva `days` desde `weeklySchedule`.

### 6.4 Inicio de rutina recomendada
1. `TodayPage` construye check-in efectivo y llama `generateRecommendation`.
2. Usuario pulsa «Empezar» → `startSource` → `buildPlayerPlan` (nuevo `sessionId`) → `/player`.
3. `usePlayer` arranca (`begin`), persiste `activeSession`, guarda `SessionLog` al completar.
- **Riesgos:** si el plan no llega por estado de ruta y no hay sesión activa, `/player` queda `idle`.

### 6.5 Inicio de rutina predefinida / propia
- `RoutineDetailPage` → `startSession` con `templateId`. Mismo pipeline que 6.4.

### 6.6 Consulta de biblioteca
- Filtra en memoria sobre `exercises`; abre detalle por `slug`.

### 6.7 Finalización de sesión
1. Auto-avance o «Terminar» → estado `completed`.
2. `buildLog` crea `SessionLog` con todos los items como completados (Observación: **no
   distingue saltos ni series parciales reales**, los marca todos completos).
3. Guarda log, limpia sesión activa, muestra `SessionSummary`; al guardar ratings actualiza log.

### 6.8 Consulta de historial
- `/progress` lista `sessions.list()` (orden descendente por `startedAt`), permite borrar.

### 6.9 Uso de respiración guiada
- `/breathe` → plan → `/breathe/session` → `useBreathingPlayer` → log al terminar/abandonar.

### 6.10 Gestión de favoritos
- `useFavorites.toggle('exercise'|'routine', id)`; persiste `Favorite`.

### 6.11 Ajustes
- `/profile`: toggles y set-rest → `settings.save`/`profile.save`; recordatorios →
  `reconcileReminders`.

---

# 7. Información almacenada

## 7.1 Mecanismos

| Mecanismo | Uso real | Observaciones |
| --- | --- | --- |
| **IndexedDB vía Dexie** (`LliureDatabase`, nombre `lliure`) | Todo el estado de usuario | 14 tablas; esquema v5 |
| **`localStorage`** | Solo idioma (`lliure.lang`) y caché de detección i18next | Prohibido para sesiones/evaluaciones |
| **Estado en memoria** | Analítica local (`events[]`), consentimiento (`consent`) | Se pierde al recargar |
| **Bundle estático** | Contenido (ejercicios, rutinas, evaluaciones, fuentes) | No se persiste |

## 7.2 Tabla de entidades

| Entidad | Propósito | Campos clave | Persistencia | Relaciones | Observaciones |
| --- | --- | --- | --- | --- | --- |
| `UserProfile` | Perfil y preferencias | `id, sports, sportProfiles, weeklySessions, trainingDays, doubleDays, weeklySchedule, goals, equipment, sensitiveRegions, preferredSessionMinutes, setRestSeconds, locale` | `profiles` | 1 fila (primera) | V1 `sports`/`weeklySessions` conservados |
| `UserSportProfile` | Deporte del usuario | `sportId, priority, level, weeklyFrequency, sessionMinutes, days, sessionTypes, nextSessionAt, dominantSide, seasonPhase` | embebido en perfil | catálogo | Fuente principal del motor |
| `WeeklyPlan` | Actividades por día | `id ('plan-<lunes>'), weekStart, days[]` | `weeklyPlans` | perfil | `routineIds` vacío (ADR 0019) |
| `DailyCheckIn` | Estado diario | `id, createdAt, stiffness, fatigue, pain, painRegions, domsRegions, redFlags, nextActivity, availableMinutes, energy?, recovery?, stiffnessByRegion?, sorenessByRegion?` | `checkIns` | perfil/sesiones | Campos opcionales no recogidos en UI |
| `SessionLog` | Sesión ejecutada | `id, templateId?, startedAt, completedAt?, plannedItems, completedItems, preCheckInId?, postStiffness?, postPain?, usefulness?, notes?, followUp24h?` | `sessions` | ejercicios/check-in | — |
| `AssessmentResult` | Evaluación funcional | `id, protocolId, protocolVersion, performedAt, side?, value, unit, pain, warmedUp, notes?` | `assessments` | protocolo (content) | — |
| `CustomRoutine` | Rutina propia | `id, name(es), items, createdAt, updatedAt` | `customRoutines` | ejercicios | Nombre solo `es` |
| `Favorite` | Favorito | `id, refType('exercise'\|'routine'), refId, createdAt` | `favorites` | ejercicio/rutina | — |
| `Restriction` | Restricción por región | `id, region, reason, until?` | `restrictions` | regiones | **Sin UI de creación** |
| `AppSettings` | Ajustes | `theme, locale, haptics, sound, voice, analyticsConsent?` | `settings` (id `'app'`) | — | Tema sin control |
| `Reminder` | Recordatorio | `id, label, time, days, enabled, kind('morning'\|'night'\|'assessment')` | `reminders` | — | — |
| `ActiveSessionRecord` | Snapshot del reproductor | `id('active'), plan, status, stepIndex, remainingMs, savedAtMs` | `activeSessions` | plan | 1 fila |
| `CustomBreathingPreset` | Preset de respiración | `id, name, pattern, cycles, createdAt, updatedAt` | `breathingPresets` | — | Nombre libre |
| `BreathingSessionLog` | Sesión de respiración | `id, mode, custom, presetId?, presetNameKey?, presetName?, startedAt, completedAt?, minutes, cyclesCompleted, cyclesPlanned, completed` | `breathingSessions` | — | Completa o parcial |
| `SyncMeta` | Metadatos de esquema | `key, value` | `meta` | — | `schemaVersion`, `appliedMigrations`, `contentVersion` |

## 7.3 Tipos centrales (TypeScript inferido del código)

```ts
// src/domain/profile/types.ts
type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

type UserProfile = {
  id: string
  name?: string
  sports: Sport[]
  weeklySessions: Partial<Record<Sport, number>>
  sportProfiles?: UserSportProfile[]
  trainingDays: Weekday[]
  doubleDays: Weekday[]
  weeklySchedule?: Record<Weekday, ActivityKind[]>
  goals: Goal[]
  equipment: Equipment[]
  sensitiveRegions: BodyRegion[]
  preferredSessionMinutes: number
  setRestSeconds?: number
  locale: SupportedLocale
  onboardingCompletedAt?: string
}
```

```ts
// src/domain/session/types.ts
type ActivityKind = SportId | 'rest'

type DailyCheckIn = {
  id: string
  createdAt: string
  stiffness: number
  fatigue: number
  pain: number
  painRegions: BodyRegion[]
  domsRegions: BodyRegion[]
  redFlags: string[]
  nextActivity?: { kind: ActivityKind; startsInMinutes: number }
  availableMinutes: number
  energy?: number
  recovery?: number
  stiffnessByRegion?: Partial<Record<BodyRegion, number>>
  sorenessByRegion?: Partial<Record<BodyRegion, number>>
}

type SessionLog = {
  id: string
  templateId?: string
  startedAt: string
  completedAt?: string
  plannedItems: SessionItem[]
  completedItems: CompletedSessionItem[]
  preCheckInId?: string
  postStiffness?: number
  postPain?: number
  usefulness?: number
  notes?: string
  followUp24h?: { recordedAt: string; pain: number; stiffness: number }
}
```

```ts
// src/domain/sports/types.ts
type UserSportProfile = {
  sportId: SportId
  priority: 'primary' | 'secondary'
  level: 'beginner' | 'intermediate' | 'advanced'
  weeklyFrequency: number
  sessionMinutes: number
  days: Weekday[]
  sessionTypes: SportSessionType[]
  nextSessionAt?: string
  dominantSide?: 'left' | 'right' | 'none'
  seasonPhase?: 'off' | 'pre-season' | 'in-season' | 'recovery'
  customName?: string
}
```

```ts
// src/domain/recommendation/types.ts
type Recommendation = {
  status: 'ready' | 'modify' | 'stop'
  primary?: GeneratedRoutine
  alternatives: GeneratedRoutine[]
  reasons: { key: string; params?: Record<string, string | number> }[]
  excludedMethods: { method: Method; reasonKey: string }[]
  safetyMessageKey?: string
}
```

## 7.4 Riesgos de datos

- **Un solo usuario**: `settings`/`activeSessions` usan ids fijos; `profiles` usa la primera
  fila. No hay multiusuario.
- **Migración 004** hace `modify` in-place sobre todos los perfiles; si falla a mitad, Dexie
  garantiza atomicidad por transacción, pero conviene testear upgrade real (hay
  `persistence.test.ts`).
- **Export/import** es **destructivo** (limpia y reescribe todas las tablas) y **no incluye
  `activeSessions` ni `reminders` ni `meta`** en `ExportData` → tras importar, los
  recordatorios programados y la sesión activa quedan desincronizados (Observación).
- **Analítica y consentimiento** viven en memoria: se pierden al recargar (se reinicializan
  desde ajustes al montar el hook).
- **`CustomRoutine.name` solo `es`** → no se localiza en ca/en.

---

# 8. Listado completo de deportes

**Estado actual:** catálogo dirigido por datos en `src/domain/sports/catalog.ts`
(`SPORT_CATALOG_VERSION = '1.0.0'`), **36 deportes**, familias
`strength|endurance|mountain|team|racket|combat|precision|climbing|gymnastics|water|snow|general`.
Los pesos `regionDemands`/`movementDemands` (0–1) son **prioridades editoriales** (comentario
explícito en el archivo). El motor **no enumera ids**: resuelve por `sportForActivity`.

| # | id/slug | Familia | Tipos de sesión | Señales de carga | Planes por defecto | Evidencia | Reglas/`preferredTiming` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | strength-training | strength | strength, hypertrophy | ground-reaction, eccentric | strength-lower, strength-upper, ramp-universal | moderate | — |
| 2 | powerlifting | strength | strength, power | ground-reaction, eccentric | strength-lower, strength-upper, ramp-universal | moderate | — |
| 3 | weightlifting | strength | strength, power | overhead, ground-reaction | pre-weightlifting, overhead-shoulder, ramp-universal | moderate | — |
| 4 | crossfit | strength | strength, power, endurance | overhead, ground-reaction, endurance | pre-crossfit, overhead-shoulder, ramp-universal | moderate | `pre-crossfit` |
| 5 | calisthenics | strength | strength, skill | overhead, grip | pre-gymnastics, overhead-shoulder, ramp-universal | limited | — |
| 6 | bodybuilding | strength | hypertrophy, strength | eccentric, overhead | strength-upper, strength-lower, ramp-universal | limited | — |
| 7 | running | endurance | endurance, speed | ground-reaction, sprint, eccentric | pre-running, post-run, ramp-universal | moderate | `pre-workout` |
| 8 | trail-running | endurance | endurance, speed | ground-reaction, eccentric, endurance | pre-hiking, post-hiking, ramp-universal | moderate | — |
| 9 | road-cycling | endurance | endurance | endurance, rotational | pre-cycling, post-cycling, ramp-universal | expert-consensus | — |
| 10 | mtb | endurance | endurance, skill | impact, rotational, endurance | pre-cycling, post-cycling, ramp-universal | limited | — |
| 11 | swimming | water | endurance, skill | overhead, endurance | swim-dryland, overhead-shoulder, ramp-universal | moderate | — |
| 12 | triathlon | endurance | endurance | endurance, overhead | pre-running, swim-dryland, ramp-universal | moderate | — |
| 13 | hiking | mountain | endurance, recovery | ground-reaction, eccentric, endurance | pre-hiking, post-hiking, ramp-universal | moderate | `morning`; **excluye eccentric always** |
| 14 | football | team | team, speed, skill | sprint, ground-reaction, eccentric, impact | pre-football, post-run, ramp-universal | moderate | — |
| 15 | futsal | team | team, speed | sprint, ground-reaction, impact | pre-football, post-run, ramp-universal | limited | — |
| 16 | basketball | team | team, power, speed | ground-reaction, jump, impact, eccentric | pre-basketball, post-run, ramp-universal | moderate | — |
| 17 | volleyball | team | team, power | jump, overhead, ground-reaction | pre-volleyball, overhead-shoulder, ramp-universal | limited | — |
| 18 | handball | team | team, power | rotational, overhead, impact | pre-racket, overhead-shoulder, ramp-universal | limited | — |
| 19 | rugby | team | team, strength, power | impact, ground-reaction, eccentric | pre-striking, strength-lower, ramp-universal | limited | — |
| 20 | hockey | team | team, speed | eccentric, rotational, sprint | pre-football, strength-lower, ramp-universal | limited | — |
| 21 | tennis | racket | skill, power, speed | rotational, sprint, eccentric | pre-racket, overhead-shoulder, ramp-universal | limited | — |
| 22 | padel | racket | skill, speed | rotational, impact | pre-racket, overhead-shoulder, ramp-universal | limited | — |
| 23 | badminton | racket | skill, speed, power | jump, ground-reaction, overhead | pre-racket, overhead-shoulder, ramp-universal | limited | — |
| 24 | golf | precision | skill, mobility | rotational | pre-golf, ramp-universal | moderate | `pre-workout` |
| 25 | boxing | combat | combat, power, endurance | impact, rotational, endurance | pre-striking, ramp-universal | limited | `pre-combat`; **excluye pnf+eccentric imminent** |
| 26 | kickboxing | combat | combat, power, endurance | impact, rotational, eccentric | pre-striking, ramp-universal | limited | `pre-combat`; idem |
| 27 | mma | combat | combat, grappling, power, endurance | impact, rotational, eccentric, grip | pre-grappling, pre-striking, ramp-universal | limited | `pre-combat`; idem |
| 28 | bjj | combat | grappling, skill | rotational, grip, impact | pre-grappling, ramp-universal | limited | `pre-combat`; idem |
| 29 | judo | combat | combat, grappling, power | impact, rotational, grip | pre-grappling, ramp-universal | limited | `pre-combat`; idem |
| 30 | wrestling | combat | grappling, strength, power | impact, grip, ground-reaction | pre-grappling, strength-upper, ramp-universal | limited | `pre-combat`; idem |
| 31 | climbing | climbing | skill, strength | grip, overhead | pre-climbing, overhead-shoulder, ramp-universal | limited | — |
| 32 | gymnastics | gymnastics | skill, strength, power | overhead, ground-reaction, impact | pre-gymnastics, overhead-shoulder, ramp-universal | limited | — |
| 33 | rowing | water | endurance, strength | endurance, rotational | swim-dryland, ramp-universal | limited | — |
| 34 | skiing | snow | skill, power, recovery | eccentric, impact, ground-reaction | pre-ski, ramp-universal | limited | — |
| 35 | general | general | general, mobility | — | morning-brief, full-body-reset, before-sleep, ramp-universal, travel-no-equipment | expert-consensus | — |
| 36 | other | general | general, mobility | — | ramp-universal, full-body-reset | expert-consensus | nombre libre |

**Variantes:** solo `trail-running` declara `variants: [{ id: 'mountain' }]`.

**Señales de diseño (Observación):**
- `defaultPlanIds` referencian planes que existen en el catálogo (verificado por validador).
- No hay deportes «definidos pero no usados»: los 36 están en `SportId` y en el selector de
  onboarding/check-in (el check-in enumera `sportCatalog.sports`).
- **Cobertura de planes desigual**: hay familias con varios planes propios (combate,
  equipo) y otras con planes genéricos reutilizados (p. ej. `handball` usa `pre-racket`).
- Los cuatro deportes originales de la V1 (`crossfit`, `kickboxing`, `mma`, `hiking`)
  conservan su id (comentario en `taxonomy.ts`) para no invalidar datos persistidos.

---

# 9. Listado completo de ejercicios

**Estado actual:** 94 ejercicios (`v1.2.0`). **Ninguno tiene `media`** (`media: []` en todos).
21 (todos del set base escrito a mano) tienen `externalResources`. Los 73 restantes se
construyen con `defineExercise` (que **no soporta** recursos externos). Regiones: AF=ankle-foot,
KN=knee, HA=hip-adductors, TS=thoracic-spine, SS=shoulder-scapula, WE=wrist-elbow, NK=neck,
FB=full-body.

### 9.1 Set base (40, literales)

| # | id/slug | Nombre (es) | Regiones | Métodos | Deportes | Equipo | Ext |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | knee-to-wall | Rodilla a la pared | AF | dyn | cf,kb,mma,hk | wall | ✓ |
| 2 | soleus-stretch | Estiramiento de sóleo | AF | stat | cf,kb,mma,hk | wall | ✓ |
| 3 | gastrocnemius-stretch | Estiramiento de gemelo | AF | stat | cf,kb,mma,hk | wall | ✓ |
| 4 | ankle-dorsiflexion-isometric | Isométrico de dorsiflexión | AF | iso | cf,kb,mma,hk | wall | ✓ |
| 5 | ankle-dorsiflexion-rock | Balanceo de dorsiflexión | AF | dyn | cf,kb,mma,hk | wall | — |
| 6 | ankle-circle | Círculos de tobillo | AF | car | cf,kb,mma,hk | none | — |
| 7 | hip-90-90-switch | Cambios 90/90 | HA | dyn | cf,kb,mma | none | ✓ |
| 8 | hip-90-90-lift-off | Elevación 90/90 | HA | iso | cf,kb,mma | none | ✓ |
| 9 | adductor-rock-back | Balanceo de aductores | HA | dyn | cf,kb,mma,hk | none | ✓ |
| 10 | cossack-squat | Sentadilla cosaca | HA,AF | lrom | cf,kb,mma | none | ✓ |
| 11 | couch-stretch | Couch stretch | HA,KN | stat | cf,kb,mma,hk | wall | ✓ |
| 12 | hip-airplane | Hip airplane | HA,KN | dyn | cf,kb,mma | none | ✓ |
| 13 | piriformis-stretch | Estiramiento de glúteo profundo | HA | stat | cf,kb,mma,hk | none | — |
| 14 | hamstring-hinge-stretch | Estiramiento de isquios de pie | HA | stat | cf,kb,mma,hk | none | — |
| 15 | adductor-sumo-stretch | Estiramiento de aductores sumo | HA | stat | kb,mma,cf | none | — |
| 16 | open-book | Open book | TS | dyn | cf,kb,mma,hk | none | ✓ |
| 17 | thoracic-rotation-quadruped | Rotación torácica en cuadrupedia | TS,SS | dyn | cf,kb,mma | none | ✓ |
| 18 | bench-thoracic-extension | Extensión torácica en banco | TS | stat | cf,kb | bench | ✓ |
| 19 | cat-camel | Cat–camel | TS,FB | dyn | cf,kb,mma,hk | none | — |
| 20 | thoracic-windmill | Windmill torácico | TS,SS | dyn | cf,kb,mma,hk | none | — |
| 21 | foam-roller-thoracic | Extensión torácica con rulo | TS | foam | cf,kb,mma | foam-roller | — |
| 22 | shoulder-car | CAR de hombro | SS | car | cf,kb,mma | none | ✓ |
| 23 | wall-slide-liftoff | Slide en pared con elevación | SS | lrom | cf,kb,mma | wall | ✓ |
| 24 | band-external-rotation | Rotación externa con banda | SS | lrom | cf,kb,mma | band | ✓ |
| 25 | scapular-pull-up | Dominada escapular | SS | lrom | cf,kb,mma | none | ✓ |
| 26 | prone-y-raise | Y boca abajo | SS,TS | iso | cf,mma | none | — |
| 27 | sleeper-stretch | Estiramiento del dormilón | SS | stat | cf,mma,kb | none | — |
| 28 | wrist-car | CAR de muñeca | WE | car | cf,mma | none | ✓ |
| 29 | wrist-flexor-stretch | Estiramiento de flexores de muñeca | WE | stat | cf,mma | none | — |
| 30 | wrist-extensor-stretch | Estiramiento de extensores de muñeca | WE | stat | cf,mma | none | — |
| 31 | forearm-pronation-supination | Prono-supinación de antebrazo | WE | car | cf,mma,kb | none | — |
| 32 | chin-tuck | Chin tuck | NK | iso | cf,kb,mma | none | ✓ |
| 33 | cervical-rotation | Rotación cervical controlada | NK | dyn | cf,kb,mma | none | — |
| 34 | upper-trap-stretch | Estiramiento de trapecio superior | NK,SS | stat | cf,kb,mma | chair | — |
| 35 | reverse-nordic | Reverse Nordic | KN | ecc | cf,kb,mma | none | ✓ |
| 36 | terminal-knee-extension | Extensión terminal de rodilla | KN | iso | cf,kb,mma,hk | band | — |
| 37 | step-down-slow | Bajada de escalón lenta | KN | ecc | cf,kb,mma,hk | box | — |
| 38 | breathing-360 | Respiración 360° | FB | br | cf,kb,mma,hk | none | ✓ |
| 39 | box-breathing | Respiración cuadrada | FB,TS | br | cf,kb,mma | chair | — |
| 40 | crocodile-breathing | Respiración del cocodrilo | FB,TS | br | cf,kb,mma | none | — |

### 9.2 Set multideporte (54, vía `defineExercise`)

| # | id/slug | Nombre (es) | Regiones | Métodos | Deportes | Equipo |
| --- | --- | --- | --- | --- | --- | --- |
| 41 | ankle-knee-to-wall | Rodilla a la pared en carga | AF | dyn | run,cf,bb,fb,hk,wl | wall |
| 42 | bent-knee-soleus-mobilization | Movilización de sóleo con rodilla flex. | AF | dyn | run,hk,tr,bb,fb | none |
| 43 | straight-knee-calf-mobilization | Movilización de gemelo rodilla ext. | AF | dyn | run,hk,fb,bb | wall |
| 44 | tibialis-raises | Elevaciones de tibial anterior | AF | lrom,ecc | run,tr,hk,bb,fb,ski | wall |
| 45 | short-foot-hold | Sostén de pie corto | AF | iso | run,hk,bb,gym | none |
| 46 | toe-yoga | Toe yoga | AF | car | run,hk,cl,gen | none |
| 47 | single-leg-balance-reach | Equilibrio a una pierna con alcance | AF,KN | dyn | bb,fb,hk,ski,vol | none |
| 48 | controlled-calf-raise | Elevación de talones controlada | AF | ecc,lrom | run,hk,bb,fb,vol | none |
| 49 | deep-squat-pry | Deep squat pry | HA,AF | dyn | cf,wl,run,hk,gen | none |
| 50 | assisted-deep-squat-hold | Sentadilla profunda asistida | HA,AF | stat | gen,run,cf | none |
| 51 | ninety-ninety-hip-switch | Cambio de cadera 90/90 | HA | dyn | cf,bjj,kb,mma,hoc | none |
| 52 | ninety-ninety-hip-lift-off | Elevación 90/90 | HA | lrom,iso | cf,bjj,hoc,mma | none |
| 53 | hip-cars | CAR de cadera | HA | car | gen,cf,bjj,fb | wall |
| 54 | half-kneeling-hip-flexor-glute-squeeze | Flexor cadera medio arrodillado | HA | stat,iso | run,cf,fb,gen | none |
| 55 | dynamic-hamstring-sweep | Barrido dinámico de isquios | HA | dyn | run,fb,bb,hk,gen | none |
| 56 | single-leg-rdl-reach | Peso muerto una pierna con alcance | HA,KN | ecc,lrom | run,fb,bb,ski,wl | none |
| 57 | split-squat-isometric | Isométrico en zancada | KN,HA | iso | run,ski,bb,cf,wl | none |
| 58 | lateral-lunge-shift | Zancada lateral con cambio de peso | HA,KN | dyn,lrom | fb,hoc,ski,bb,gen | none |
| 59 | glute-bridge-march | Puente de glúteo con marcha | HA,KN | iso,lrom | run,gen,fb,bb | none |
| 60 | copenhagen-plank-short-lever | Plancha Copenhague palanca corta | HA | iso | fb,hoc,run,bb | bench |
| 61 | hamstring-walkout | Caminata de isquios | HA,KN | ecc | run,fb,bb,ski | none |
| 62 | cat-cow | Gato–camello | TS | dyn | gen,cf,run,golf,rc | none |
| 63 | quadruped-thoracic-rotation | Rotación torácica a cuatro apoyos | TS | dyn | cf,golf,sw,kb,gen | none |
| 64 | open-book-rotation | Rotación «libro abierto» | TS,SS | dyn | sw,golf,kb,tn,gen | none |
| 65 | half-kneeling-thoracic-rotation | Rotación torácica medio arrodillado | TS | dyn | golf,tn,sw,cf,gen | none |
| 66 | wall-thoracic-extension | Extensión torácica en pared | TS | stat,lrom | sw,cf,wl,golf,gen | wall,foam-roller |
| 67 | segmental-roll-down | Rodillo segmentario hacia abajo | TS | dyn | gen,cf | none |
| 68 | dead-bug-breathing | Dead bug con respiración | FB,TS | br,iso | gen,run,wl | none |
| 69 | bird-dog-reach | Bird dog con alcance | FB,TS | iso,lrom | run,gen,fb | none |
| 70 | pallof-press-hold | Press Pallof con sostenimiento | FB,TS | iso | run,fb,cf,gen | band |
| 71 | wall-slide | Deslizamiento en pared | SS,TS | dyn | sw,vol,cf,wl,gen | wall |
| 72 | scapular-push-up | Flexión escapular | SS | lrom,dyn | cf,cal,sw,gym | none |
| 73 | serratus-wall-slide | Deslizamiento de serrato en pared | SS | lrom | sw,vol,cf,gen | wall |
| 74 | band-pull-apart | Apertura con banda | SS | lrom | sw,row,tn,gen | band |
| 75 | prone-y-t-w | Y-T-W en prono | SS,TS | iso,lrom | sw,row,vol,gen | none |
| 76 | shoulder-cars | CAR de hombro | SS,TS | car | gen,sw,cf,vol | none |
| 77 | wall-shoulder-flexion-lift-off | Flexión hombro con despegue pared | SS | iso,lrom | sw,gym,cf,vol | wall |
| 78 | cross-body-posterior-shoulder-stretch | Estiramiento posterior hombro | SS | stat | sw,gen,cf | none |
| 79 | bottoms-up-carry | Paseo con pesa invertida | SS,WE | lrom,iso | cf,wl,gen | kettlebell,dumbbell |
| 80 | overhead-carry | Paseo sobre la cabeza | SS,TS | lrom | cf,wl,gen | dumbbell,kettlebell |
| 81 | wrist-extension-rock | Balanceo de extensión de muñeca | WE | dyn | cf,gym,cl,gen | none |
| 82 | wrist-flexion-rock | Balanceo de flexión de muñeca | WE | dyn | cf,gym,cl,gen | none |
| 83 | finger-tendon-glides | Deslizamientos de tendones de dedos | WE | car | cl,gen | none |
| 84 | neck-controlled-rotation | Rotación cervical controlada | NK | car | gen,rc,bx,mma | none |
| 85 | neck-isometric-four-way | Isométricos cervicales 4 direcciones | NK | iso | bx,mma,rg,gen | none |
| 86 | snap-down-to-stick | Snap down y frenar | KN,AF | dyn | bb,fb,vol,ski,hb | none |
| 87 | pogo-hop-low | Pogo saltos bajos | AF,KN | dyn | run,bb,vol,fb,ski | none |
| 88 | lateral-bound-stick | Salto lateral y fijar | KN,AF | dyn | bb,fb,vol,ski | none |
| 89 | deceleration-step-down | Desaceleración bajando escalón | KN,HA | ecc | run,bb,fb,ski | steps |
| 90 | drop-landing-stick | Aterrizaje desde cajón | KN,AF | dyn | bb,vol,fb,ski | box |
| 91 | change-of-direction-brake-step | Paso de frenado en cambio dirección | KN,AF | dyn | fb,bb,tn,hb,rg | none |
| 92 | shadow-swing-progression | Progresión de swing en sombra | SS,TS | dyn | bx,kb,mma,tn | none |
| 93 | shadow-kick-progression | Progresión de patada en sombra | HA,AF | dyn | kb,mma,bx | none |
| 94 | practice-swing-progression | Progresión de swing específico | TS,HA,SS | dyn | golf,tn,pdl | none |

**Observaciones / inconsistencias**
- **Sin media:** `missingExerciseMedia` (`src/content/exercises/index.ts`) devuelve los 94 slugs.
- **Solapamientos conceptuales** (ids distintos, mismo movimiento): `hip-90-90-switch` vs
  `ninety-ninety-hip-switch`; `hip-90-90-lift-off` vs `ninety-ninety-hip-lift-off` (mismo
  nombre es «Elevación 90/90»); `shoulder-car` vs `shoulder-cars`; `cat-camel` vs `cat-cow`;
  `open-book` vs `open-book-rotation`; `wrist-car` vs `wrist-extension-rock`;
  `prone-y-raise` vs `prone-y-t-w`.
- **`alternatives` nunca poblado** en ningún ejercicio (aunque el tipo y la UI lo soportan).
- **`contraindicationTags`** solo en el set base; los 54 multideporte quedan `[]`.
- **Traducción de señales de parada**: los multideporte solo dan `es`; `defineExercise` rellena
  ca/en genéricos (`GENERIC_STOP_SIGNALS`).
- **Sin referencias rotas**: todas las `regressions`/`progressions` e items de rutina
  resuelven a uno de los 94 ids (validador: 0 errores).

---

# 10. Rutinas predefinidas

**Estado actual:** 40 plantillas (13 en `routines.ts`, 27 en `multisport-plans.ts` con
`definePlan`). Tipos (`RoutineKind`): `morning|night|pre-workout|pre-crossfit|pre-combat|
post-workout|focus|recovery|mobility|universal`. Todas no editables; visibles en `/routines`.

| id/slug | Nombre (es) | Kind | min | items | Ref. de ejercicios |
| --- | --- | --- | --- | --- | --- |
| morning-7 | Mañana 7 min | morning | 7 | 8 | thoracic-rotation-quadruped, hip-90-90-switch, knee-to-wall, shoulder-car, wrist-car |
| night-10 | Noche 10 min | night | 10 | 8 | open-book, couch-stretch, adductor-rock-back, soleus-stretch |
| pre-crossfit-8 | Pre-CrossFit 8 min | pre-crossfit | 8 | 7 | knee-to-wall, cossack-squat, thoracic-rotation-quadruped, wall-slide-liftoff |
| pre-combat-10 | Pre-kickboxing/MMA 10 min | pre-combat | 10 | 9 | hip-90-90-switch, adductor-rock-back, hip-airplane |
| ankle-12 | Tobillo 12 min | focus | 12 | 6 | knee-to-wall, soleus-stretch |
| hip-kicks-15 | Cadera para patadas 15 min | focus | 15 | 7 | hip-90-90-switch, cossack-squat, adductor-rock-back, hip-90-90-lift-off, couch-stretch |
| overhead-front-rack-12 | Overhead/front rack 12 min | focus | 12 | 7 | bench-thoracic-extension, open-book, wall-slide-liftoff, scapular-pull-up, band-external-rotation |
| recovery-soft-15 | Recuperación suave 15 min | recovery | 15 | 6 | shoulder-car, wrist-car, hip-90-90-switch, open-book |
| wrist-forearm-6 | Muñeca y antebrazo 6 min | focus | 6 | 5 | wrist-car, forearm-pronation-supination, wrist-flexor-stretch, wrist-extensor-stretch |
| neck-desk-7 | Cuello y espalda alta 7 min | focus | 7 | 5 | chin-tuck, cervical-rotation, upper-trap-stretch |
| shoulder-posterior-12 | Hombro posterior y escápula 12 min | focus | 12 | 5 | shoulder-car, wall-slide-liftoff, prone-y-raise, band-external-rotation, sleeper-stretch |
| posterior-chain-13 | Cadena posterior 13 min | focus | 13 | 6 | cat-camel, piriformis-stretch, hamstring-hinge-stretch, adductor-sumo-stretch, couch-stretch |
| breathing-reset-6 | Reinicio con respiración 6 min | recovery | 6 | 5 | crocodile-breathing, breathing-360, piriformis-stretch, box-breathing |
| morning-brief | Movilidad matinal breve | morning | 6 | 5 | cat-cow, hip-90-90-switch, shoulder-cars, ankle-dorsiflexion-rock, dead-bug-breathing |
| full-body-reset | Reset de cuerpo completo | recovery | 15 | 6 | cat-cow, deep-squat-pry, quadruped-thoracic-rotation, wall-slide, dynamic-hamstring-sweep, glute-bridge-march |
| before-sleep | Antes de dormir | night | 8 | 5 | assisted-deep-squat-hold, cross-body-posterior-shoulder-stretch, half-kneeling-hip-flexor-glute-squeeze, wall-thoracic-extension, dead-bug-breathing |
| ramp-universal | RAMP universal | pre-workout | 10 | 8 | cat-cow, glute-bridge-march, band-pull-apart, deep-squat-pry, quadruped-thoracic-rotation, snap-down-to-stick |
| travel-no-equipment | Viaje sin material | mobility | 10 | 6 | cat-cow, ninety-ninety-hip-switch, open-book-rotation, shoulder-cars, single-leg-balance-reach, segmental-roll-down |
| pre-running | Pre-running | pre-workout | 10 | 5 | ankle-knee-to-wall, bent-knee-soleus-mobilization, dynamic-hamstring-sweep, single-leg-balance-reach, pogo-hop-low |
| post-run | Recuperación tras carrera | post-workout | 12 | 5 | soleus-stretch, gastrocnemius-stretch, half-kneeling-hip-flexor-glute-squeeze, glute-bridge-march, cat-cow |
| pre-cycling | Preparación para ciclismo | pre-workout | 10 | 5 | cat-cow, wall-thoracic-extension, quadruped-thoracic-rotation, neck-controlled-rotation, hip-cars |
| post-cycling | Reset post-ciclismo | post-workout | 10 | 4 | wall-thoracic-extension, open-book-rotation, neck-controlled-rotation, half-kneeling-hip-flexor-glute-squeeze |
| swim-dryland | Dry-land de natación | focus | 12 | 6 | wall-slide, band-pull-apart, prone-y-t-w, wall-shoulder-flexion-lift-off, serratus-wall-slide, quadruped-thoracic-rotation |
| overhead-shoulder | Hombro por encima de la cabeza | focus | 12 | 6 | shoulder-cars, wall-thoracic-extension, wall-slide, band-external-rotation, prone-y-t-w, overhead-carry |
| pre-football | Pre-fútbol / fútbol sala | pre-workout | 12 | 6 | adductor-rock-back, cossack-squat, lateral-lunge-shift, single-leg-balance-reach, change-of-direction-brake-step |
| pre-basketball | Pre-baloncesto | pre-workout | 12 | 5 | ankle-knee-to-wall, glute-bridge-march, single-leg-balance-reach, lateral-bound-stick, snap-down-to-stick |
| pre-volleyball | Pre-voleibol | pre-workout | 12 | 5 | ankle-knee-to-wall, wall-slide, scapular-push-up, snap-down-to-stick, pogo-hop-low |
| pre-racket | Pre-tenis / pádel | pre-workout | 12 | 5 | shoulder-cars, band-pull-apart, quadruped-thoracic-rotation, hip-cars, practice-swing-progression |
| pre-golf | Pre-golf | pre-workout | 10 | 5 | cat-cow, hip-cars, open-book-rotation, half-kneeling-thoracic-rotation, practice-swing-progression |
| strength-lower | Fuerza: tren inferior | focus | 12 | 5 | ankle-knee-to-wall, deep-squat-pry, cossack-squat, glute-bridge-march, split-squat-isometric |
| strength-upper | Fuerza: tren superior | focus | 12 | 5 | shoulder-cars, wall-slide, scapular-push-up, band-pull-apart, bottoms-up-carry |
| pre-weightlifting | Pre-halterofilia | pre-workout | 12 | 5 | ankle-knee-to-wall, deep-squat-pry, wall-thoracic-extension, shoulder-cars, overhead-carry |
| pre-crossfit | Pre-CrossFit / funcional | pre-crossfit | 10 | 5 | cat-cow, deep-squat-pry, shoulder-cars, scapular-push-up, snap-down-to-stick |
| pre-striking | Pre-striking | pre-combat | 10 | 5 | hip-cars, adductor-rock-back, shadow-swing-progression, shadow-kick-progression, neck-controlled-rotation |
| pre-grappling | Pre-grappling | pre-combat | 12 | 5 | ninety-ninety-hip-switch, quadruped-thoracic-rotation, adductor-rock-back, bird-dog-reach, neck-isometric-four-way |
| pre-climbing | Pre-escalada | pre-workout | 10 | 5 | finger-tendon-glides, wrist-extension-rock, scapular-push-up, wall-slide, prone-y-t-w |
| pre-hiking | Pre-senderismo | pre-workout | 10 | 5 | ankle-knee-to-wall, bent-knee-soleus-mobilization, single-leg-balance-reach, lateral-lunge-shift, glute-bridge-march |
| post-hiking | Recuperación de montaña | post-workout | 12 | 5 | soleus-stretch, gastrocnemius-stretch, half-kneeling-hip-flexor-glute-squeeze, controlled-calf-raise, cat-cow |
| pre-gymnastics | Pre-gimnasia / calistenia | pre-workout | 12 | 6 | wrist-extension-rock, wrist-flexion-rock, shoulder-cars, wall-slide, scapular-push-up, toe-yoga |
| pre-ski | Pre-esquí / snowboard | pre-workout | 12 | 5 | ankle-knee-to-wall, single-leg-balance-reach, cossack-squat, lateral-lunge-shift, snap-down-to-stick |

**Clasificación (Observación):**
- **Universales:** `ramp-universal`, `travel-no-equipment`, `morning-brief`, `full-body-reset`,
  `before-sleep`.
- **Por deporte/familia:** pre-running, post-run, pre-cycling, post-cycling, swim-dryland,
  overhead-shoulder, pre-football, pre-basketball, pre-volleyball, pre-racket, pre-golf,
  strength-lower/upper, pre-weightlifting, pre-crossfit, pre-striking, pre-grappling,
  pre-climbing, pre-hiking, post-hiking, pre-gymnastics, pre-ski.
- **Mañana:** morning-7, morning-brief. **Noche:** night-10, before-sleep.
- **Recuperación:** recovery-soft-15, full-body-reset, breathing-reset-6.
- **Respiración:** breathing-reset-6 (contiene ejercicios de respiración).
- **Legacy/duplicidad:** `pre-crossfit-8` (kind `pre-crossfit`) vs `pre-crossfit` (nuevo);
  `morning-7` vs `morning-brief`; `night-10` vs `before-sleep`. Hay solape funcional.

---

# 11. Algoritmos de rutinas dinámicas

La generación dinámica tiene **dos capas**:

1. **Motor de recomendación** — `src/domain/recommendation/engine.ts` (`generateRecommendation`),
   función pura con catálogo/políticas inyectados.
2. **Planificador diario** — `src/domain/planning/daily-plan.ts` (`planDay`), capa fina que
   reutiliza el motor para componer el plan de un día a partir del horario y del historial
   (ADR 0019). **Observación:** `planDay` está implementado y testeado (`daily-plan.test.ts`),
   pero **la pantalla Hoy no lo invoca directamente**; Hoy llama a `generateRecommendation`
   con el check-in efectivo. `planDay` queda como utilidad de dominio.

## 11.1 Pipeline textual (motor)

```
input { checkIn, profile, recentSessions, recentCheckIns, restrictions, now }
  │
  ├─ 1. Banderas rojas (painFlags) ───────────────► status 'stop' (no rutina)
  ├─ 2. Semáforo readiness (pain/fatigue) ───────► 'red' → 'stop'
  ├─ 2b. Tendencia de check-ins (7 días) ────────► 'cautious'
  ├─ 3-5. Demanda de la próxima actividad + reglas pre-sesión del deporte
  │        + exclusión de fatiga contraproducente (eccentric/loaded-rom/noche)
  ├─ 6. Objetivo primario (y ≤1 secundario)
  ├─ 7. Filtrar (método excluido, restricciones, equipo) + puntuar + ordenar
  ├─ 8. Ajustar volumen (multiplicador ámbar) y minutos objetivo (topes por contexto)
  ├─ 9. Validar tiempo mínimo (4 min) ───────────► status 'modify' sin primary
  ├─ buildGeneratedRoutine (reparto de tiempo, min 3 / max 8 ejercicios)
  ├─ alternativas (hasta 2, excluyendo ids usados)
  └─ 10. Explicar (reasons + excludedMethods)
output Recommendation
```

## 11.2 Pseudocódigo

```
function generateRecommendation(input, catalog, policy, safetyPolicy, sports, weights):
  hour = now.hour; isNight = hour >= 21 || hour < 6
  activity = checkIn.nextActivity
  imminent = activity && activity.startsInMinutes <= 180

  ctx = buildRecommendationContext(checkIn, now, {imminent, 21, 6})
  if hasBlockingPainFlag(ctx.painFlags): return STOP(redFlag)

  readiness = computeReadiness({pain, fatigue, hasRedFlag:false}, safetyPolicy)
  if readiness == 'red': return STOP(red)

  trend = analyzeCheckInTrend(recentCheckIns, now, checkIn.id, policy)
  cautious = readiness=='amber' || trend.persistentPain || trend.persistentFatigue

  activitySport = sportForActivity(sports, activity.kind)
  isCombat = activitySport.family == 'combat'
  activityRegions = topRegionsOfProfile(activitySport)     // umbral 0.4, máx 4
  isDoubleDay = profile.doubleDays.includes(weekday(now))

  excluded = {} ; reasons = []
  for rule in activitySport.preSessionRules:                  // when imminent|always
    if rule.when=='imminent' && !imminent: continue
    for m in rule.excludeMethods: excluded[m] = rule.reasonKey
  if imminent: reasons += imminentActivity
  if 'ankle-foot' in checkIn.domsRegions && activitySport excluye eccentric:
     excluded.eccentric = calfDomsHiking
  if domsRegions nonempty && eccentric not excluded: excluded.eccentric = domsEccentric
  if isNight && !activity: excluded += {eccentric, loaded-rom}; reasons += night
  if cautious: excluded.eccentric ??= (amber|persistent); reasons += amber
  else: reasons += green
  ... doubleDay reason ...

  primaryGoal = pickPrimaryGoal(profile, activityRegions, isNight)
  secondaryGoal = profile.goals.find(g => g != primaryGoal)
  combined = combineSportDemands(deriveUserSportProfiles(profile), sports)
  targetRegions = activityRegions ∪ topRegions(combined) ∪ GOAL_REGIONS[primary] ∪ GOAL_REGIONS[secondary]
  targetTiming = activitySport.preferredTiming ?? (activity ? 'dedicated' : isNight ? 'night' : hour<11 ? 'morning' : 'dedicated')
  targetMethods = isNight ? [static,breathing,car] : imminent&&isCombat ? [dynamic,car] : [dynamic,car,loaded-rom]

  recentLoad = collectRecentLoad(recentSessions, catalog, now, 48h)
  if recentLoad.eccentric && intersects(recentLoad.regions, targetRegions): excluded.eccentric ??= recentLoad

  allowed(ex) = no excluded method ∧ no restricted region ∧ equipo ⊆ profile.equipment
  pool = catalog.exercises.filter(allowed).map(score).filter(score>0).sort(desc, tie→id)
  if checkIn.availableMinutes < 4: return MODIFY(notEnoughTime)

  volumeMultiplier = cautious ? 0.6 : 1
  targetMinutes = min(available, profile.preferredSessionMinutes)
  if imminent && (isCombat || strength): targetMinutes = min(target, 10)
  if doubleDay: targetMinutes = min(target, 8)
  if isNight && !activity: targetMinutes = min(target, 10)
  targetMinutes = max(min(targetMinutes, available), min(4, available))

  primary = buildGeneratedRoutine(pool, targetMinutes, volumeMultiplier, ...)
  alternatives = addAlternative(targetMinutes-3), addAlternative(targetMinutes-6)
  reasons += duration(targetMinutes)
  return status = cautious ? 'modify' : 'ready', primary, alternatives, reasons, excluded
```

## 11.3 Scoring de ejercicios

Todos los términos son 0–1; los pesos viven en `src/domain/recommendation/weights.ts`
(`SCORING_VERSION='1.0.0'`):

| Término | Peso | Valor |
| --- | --- | --- |
| `sportDemandMatch` | 0.25 | `max` de `combinedRegions[región]` sobre las regiones del ejercicio |
| `nextSessionMatch` | 0.20 | 1 si el ejercicio toca alguna región de la próxima actividad, si no 0 |
| `userNeedMatch` | 0.18 | 1 si toca una región «necesitada» (sensibles+dolor+agujetas+rigidez) |
| `goalMatch` | 0.12 | 1 si cumple el objetivo primario, 0.5 el secundario, 0 si no |
| `phaseFit` | 0.10 | 1 si su método está en `targetMethods` o su timing incluye `targetTiming` |
| `preferenceAndAdherence` | 0.07 | constante 1 (placeholder, sin señal real) |
| `noveltyWithoutRandomness` | 0.05 | 1 si no está en carga reciente, 0.3 si sí |
| `equipmentAndEnvironmentFit` | 0.03 | 1 si no requiere equipo, 0.8 si requiere |

Ajustes de readiness regional (sumados al final):
```
+ userNeedMatch * 0.4 * stiffness(región, normalizada 0–1)
- userNeedMatch * 0.6 * soreness(región, normalizada 0–1)
- 0.4  si soreness ≥ 0.8 y el método ∈ {eccentric, loaded-rom, loaded-stretch}
```
Desempate determinista por `exercise.id.localeCompare`.

## 11.4 Construcción de rutina (`buildGeneratedRoutine`)

- `targetSeconds = max(60, targetMinutes*60)`.
- `maxPerExercise = max(90, targetSeconds * maxExerciseShare[0.4])`.
- Itera la pool puntuada; por ejercicio: `scalePrescription(default, volumeMultiplier)`
  y `scaleToBudget(..., maxPerExercise)` (baja series hasta caber, mínimo 1).
- Corta si añadir supera `targetSeconds*1.15` (salvo por debajo del mínimo).
- Corta al alcanzar `minExercises=3` y `seconds ≥ 0.9*targetSeconds`, o `maxExercises=8`.
- `estimatedMinutes = max(1, round(seconds/60))`.

## 11.5 Alternativas

- `addAlternative(id, candidateMinutes)`: pool sin ids usados; exige ≥3 ejercicios.
- Etiqueta por `alternativeTitleKey` según solapamiento real de regiones/métodos con la
  principal: `alternativeShorterDifferent` | `alternativeShorter` | `alternativeDifferent` |
  `alternative`.
- Se generan `generated-alt-1` (target-3) y `generated-alt-2` (target-6).

## 11.6 Magic numbers y políticas

**Política versionada** (`DEFAULT_RECOMMENDATION_POLICY`, v2.0.0):
`imminentActivityMinutes=180`, `recentLoadHours=48`, `amberVolumeMultiplier=0.6`,
`nightHourStart=21`, `nightHourEnd=6`, `minRoutineMinutes=4`, `maxAlternatives=2`,
`maxExerciseShare=0.4`, `minExercises=3`, `maxExercises=8`, `trendDays=7`,
`trendMinSamples=3`, `trendPainThreshold=3`, `trendFatigueThreshold=6`.

**Política de seguridad** (`DEFAULT_SAFETY_POLICY`, v1.0.0):
`pain.greenMax=2`, `pain.amberMax=4`, `fatigue.greenMax=6`, `fatigue.amberMax=8`,
`amberVolumeReduction=[0.3,0.5]`.

**Hardcodes dentro del motor** (no en política): `topRegionsOfProfile` límite 4 y umbral 0.4;
regiones de `REGION_GOALS`/`GOAL_REGIONS`; `HEAVY_LOCAL_METHODS`; topes de minutos (10/8/10);
constantes de scoring (`0.4`, `0.6`, `0.4`); `soreness>=0.8`; `nightHourEnd=6` duplicado en
`WEEKDAY_BY_INDEX`/`isNight`. **Observación:** estos números **no** viven en la política
centralizada, contradiciendo el objetivo declarado de centralizarlos.

## 11.7 Hooks/servicios implicados

`TodayPage` → `generateRecommendation` (con `{exercises, routines}` de `@/content`).
`startSession`/`buildPlayerPlan` consumen `recommendation.primary.items`.
`planDay` (`daily-plan.ts`) es un envoltorio alternativo.

## 11.8 Riesgos y limitaciones del algoritmo actual

1. **Hardcodes que contradicen la política centralizada.** `nightHourEnd` aparece tanto en la
   política como literal en `weekdayOf`/`isNight`; los topes de minutos y las constantes de
   scoring están en el motor. Cambiar la política no cambia todo.
2. **Señales declaradas pero no usadas.** `RecommendationContext.moment` y `preferredGoal` se
   calculan y **no se consumen**; `targetRegions` solo se usa para el chequeo de carga reciente
   (no para puntuar); `preferenceAndAdherence` es una constante 1.
3. **Readiness regional parcial.** El check-in de la UI no recoge `energy`, `recovery`,
   `stiffnessByRegion`, `sorenessByRegion`; la readiness regional efectiva nace solo de
   `domsRegions`/`painRegions` (valores fijos 3/3).
4. **Explicabilidad limitada.** Los motivos son genéricos (green/amber/noche/doble día/
   duración) y no explican **por qué este ejercicio y no otro**; las alternativas se etiquetan
   por solapamiento, no por objetivo.
5. **Sin `customName` en el perfil de "otro".** El motor trata `other` como `general`; el
   nombre libre del deporte no llega al motor.
6. **`level`, `seasonPhase`, `dominantSide`, `nextSessionAt` sin uso en el scoring.**
   `UserSportProfile` los guarda pero el motor no los lee (salvo `priority`/`frequency` vía
   `sportWeight` y `sessionTypes` en la fusión). La personalización por nivel/temporada es
   **aspiracional**.
7. **Filtro de equipo binario.** Si el usuario no marca equipo, casi todo lo que requiere
   material se excluye; no hay degradación a variante sin material.
8. **Edge cases.** `sportForActivity` puede devolver `undefined` para una actividad no
   catalogada → sin reglas ni regiones; `profile.goals` vacío → `pickPrimaryGoal` cae a
   `general-mobility`; `availableMinutes` justo por debajo de 4 → `modify` sin rutina;
   `estimatePrescriptionSeconds` puede subestimar/sobreestimar por heurística de segundos/unidad.
9. **Duplicación conceptual.** `planDay` y `TodayPage` construyen check-ins sintéticos por
   separado (dos lógicas parecidas, `BASELINE_*` vs `plan-*`).
10. **Cobertura de tests del motor alta** (`recommendation.test.ts`, `multisport-recommendation.test.ts`,
    `recommendation-context.test.ts`, `daily-plan.test.ts`) pero **property-based** citado en
    el plan de la Fase 5 no está implementado (no hay `fast-check`).

---

# 12. Stack técnico

| Área | Tecnología | Versión (`package.json`) | Uso real | Observaciones |
| --- | --- | --- | --- | --- |
| Framework | React | ^19.3.0 | UI | `StrictMode`; sin librería de estado global |
| Lenguaje | TypeScript | ~6.0.2 | todo | `strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`; sin `baseUrl` |
| Build | Vite | ^8.3.0 | dev/build | Rolldown, ESM-only; `codeSplitting` por vendor |
| UI kit | HeroUI | ^3.2.6 (`@heroui/react`, `@heroui/styles`) | componentes | v3 sin provider; compuestos + `onPress` |
| Estilos | Tailwind CSS | ^4.3.3 (`@tailwindcss/vite`) | utilidades | CSS-first; tokens HeroUI en oklch |
| Variantes CSS | tailwind-variants ^3.3.1 / tailwind-merge ^3.7.0 | — | composición de clases | — |
| Router | react-router | ^8.4.0 | navegación | `createBrowserRouter`; `RouterProvider` de `react-router/dom` |
| Estado | React local + reducer/máquina pura | — | player/breathing | Sin Redux/Zustand/Jotai |
| Persistencia | Dexie | ^4.4.6 | IndexedDB | Tras puertos; esquema v5 |
| Animación | framer-motion | ^14.0.0 | transiciones | `MotionConfig reducedMotion="user"` |
| i18n | i18next ^26.4.2 + react-i18next ^17.0.16 + detector ^8.2.1 | — | es/ca/en | Locales tipados contra `en` |
| Charts | **propias** (`src/components/charts`) | — | SVG a mano | Sin librería de gráficas |
| Validación | **propia** (`content/validation.ts`, `domain/...`) | — | contenido/inputs | Sin zod/valibot |
| Native | Capacitor | ^8 (+ app, haptics, keyboard, local-notifications, splash, status-bar, keep-awake ^8) | Android | WebView; no-op web |
| Testing | Vitest ^5.0.3 + Testing Library + happy-dom ^20 | — | 38 ficheros | `fake-indexeddb`; cobertura V8 |
| a11y test | axe-core ^4.14.0 + vitest-axe ^0.1.0 | — | `a11y.test.tsx` | color-contrast desactivado en happy-dom |
| Lint | oxlint | ^1.81.0 | `bun run lint` | No ESLint |
| Formato | Prettier | ^3 | `format`/`format:check` | — |
| Runner/scripts | Bun + tsx ^4.23.15 | — | build/content/android | `bun.lock` |
| Analítica | local en memoria | — | `infrastructure/analytics` | Sin red; opt-in |
| Node | 24 (entorno) | — | CLI Capacitor | — |

**No presentes:** librería de formularios, de estado servidor, de gráficas, de validación,
de testing E2E (Playwright citado en la auditoría pero **no instalado**), de backend, de IA.

---

# 13. Arquitectura del código

## 13.1 Árbol simplificado (comentado)

```text
src/
  app/                     # composición de la app (no lógica de dominio)
    App.tsx                # <AppProviders><RouterProvider/></AppProviders>
    i18n/                  # init i18next + locales es/ca/en (tipados vs en)
    layout/                # AppShell (Outlet + PageTransition) + BottomNav (6 tabs)
    providers/             # AppProviders, PersistenceProvider, ThemeProvider,
                           # NativeShell, LanguageSync, persistence.ts (hooks)
    router/                # routes.tsx (tabla) + router.tsx
  domain/                  # NÚCLEO PURO (sin React/HeroUI/Capacitor/persistencia)
    shared/                # taxonomy (BodyRegion, Method, Goal, SportId, Equipment…),
                           # localized, locales, evidence
    sports/                # catalog.ts (36 deportes) + normalize + migrate + types
    exercise/              # types + prescription (estimación de dosis)
    routine/               # types + duration (estimateRoutineMinutes)
    session/               # types + checkin + player (máquina de estados)
    assessment/            # types
    recommendation/        # engine + policy + weights + context + types
    planning/              # daily-plan (planDay)
    safety/                # types + pain (banderas) + readiness (semáforo)
    profile/               # types + reminders + schedule
    progress/              # metrics + progression (puras)
    breathing/             # types + patterns + player + metrics
    analytics/             # events (tipados, saneados)
  application/             # casos de uso + puertos (depende solo de domain)
    ports/                 # repositories, active-session, breathing, reminders,
                           # notifications, export-import, analytics
    services/              # export-import (normalize), reminders (reconcile)
  infrastructure/          # implementa puertos
    persistence/           # initialize + createRepositories + dexie/{db,repositories,export-import}
    notifications/         # Capacitor local-notifications (web no-op)
    analytics/             # sink local en memoria
    haptics/ keep-awake/ media/beep
  content/                 # datos declarativos validados en build
    exercises/ routines/ assessments/ sources/
    content-manifest.ts validation.ts index.ts
  features/                # orquesta caso de uso + UI (React/HeroUI)
    onboarding/ today/ player/ exercises/ routines/ breathing/ progress/ profile/
  components/              # UI reutilizable sin lógica de dominio (o mínima)
    ui/ feedback/ charts/ motion/
  hooks/                   # useProfile, useFavorites, useAnalytics, useReminders
  lib/                     # id, time
  styles/                  # globals.css + lliure-theme.css
  tests/                   # 38 ficheros + setup.ts
scripts/                   # validate-content.ts, android.ts, generate-exercises-doc.ts
docs/ context/             # documentación y guía de producto (fuente de verdad)
```

## 13.2 Separación real por capas

- **`domain`** no importa React/HeroUI/Capacitor/persistencia ni `content` (el catálogo se
  **inyecta**). Verificado: el motor recibe `catalog` y `sports`.
- **`application`** solo depende de `domain` (puertos + servicios).
- **`infrastructure`** implementa puertos (Dexie, notificaciones, etc.).
- **`features`** orquesta UI + dominio + puertos (vía hooks).
- **`components`** es UI presentacional (con algunas excepciones que importan tipos de dominio,
  p. ej. `SafetyBanner`, `DailyBars`, `SessionSummary`).

## 13.3 Dónde vive la lógica

- **Negocio:** `domain/**` (motor, player, métricas, progresión, safety, breathing).
- **Presentación/orquestación:** `features/**` (hooks `usePlayer`, `useBreathingPlayer`,
  `useBreathingData`) y `app/**`.
- **Acceso a datos:** `application/ports` + `infrastructure/persistence/dexie`.

## 13.4 Acoplamientos fuertes / frágiles

- **`usePlayer`** es grande (~400 líneas) y concentra máquina + persistencia + háptica +
  sonido + analítica + keep-awake: punto frágil y difícil de testear como unidad (la máquina
  sí se testea aparte).
- **`TodayPage`** compone mucha lógica (check-in efectivo, recomendación, adherencia) en el
  componente; parte de esa lógica (check-in base) duplica conceptos del dominio.
- **`infrastructure/analytics`** usa estado de módulo (`events[]`) — no inyectable, poco
  testeable salvo por helpers.
- **`useAnalytics`** usa consentimiento en variable de módulo (`consent`) compartida.

## 13.5 Piezas reutilizables

`components/ui` (Select, NumberInput, SectionTitle, LanguageSwitcher, BrandMark),
`components/charts`, `components/motion`, `PlayerControls`/`PlayerTimer` (reutilizados por
respiración), `buildPlayerPlan`/`useStartSession`, `estimateRoutineMinutes`,
`formatPrescription`.

## 13.6 Patrones arquitectónicos

- **Clean/Hexagonal light**: dominio puro + puertos/adaptadores.
- **Reducer/máquina de estados** para el reproductor.
- **Políticas versionadas** (recomendación, seguridad) y **catálogo dirigido por datos**.
- **Repository pattern** tras interfaces.
- **Composición de providers** en `AppProviders`.

---

# 14. Persistencia, seeds y migraciones

## 14.1 Qué se guarda

14 tablas Dexie (`LliureDatabase`): `sessions, checkIns, assessments, profiles, weeklyPlans,
customRoutines, favorites, restrictions, settings, activeSessions, reminders,
breathingPresets, breathingSessions, meta`. Ver §7.

## 14.2 Inicialización

`PersistenceProvider` crea `LliureDatabase` **solo si existe `indexedDB`** (o inyecta repos en
tests), y ejecuta `initializePersistence(db, contentManifest.version)` que:
1. `db.open()`.
2. Escribe `schemaVersion` si falta.
3. Reconstruye `appliedMigrations` (unión de `MIGRATIONS` y lo ya aplicado) → idempotente.
4. Sella `contentVersion` si cambió.

Estados: `initializing | ready | error | unavailable`.

## 14.3 Seeds

- **No hay seed de datos de usuario**: la app arranca vacía y depende del onboarding.
- El **contenido** (ejercicios/rutinas/evaluaciones) es estático del bundle, no se siembra en
  IndexedDB (`createContentExerciseRepository` sirve `exercises` del bundle).

## 14.4 Versionado y migraciones

- `SCHEMA_VERSION = 5`; `MIGRATIONS = [001_initial, 002_active_session, 003_reminders,
  004_multisport_profile, 005_breathing]`.
- **001** tablas base. **002** `activeSessions`. **003** `reminders`. **004** `upgrade` que
  aplica `migrateProfileToMultisport` (idempotente). **005** `breathingPresets`/`breathingSessions`.
- **Export schema version = 2**; `normalizeImportBundle` rellena arrays faltantes con `[]`
  (compatible con exports v1) y rechaza `app !== 'lliure'` o `schemaVersion` futuro.

## 14.5 ¿Idempotentes?

- Migraciones Dexie: **sí** por diseño (004 comprueba `sportProfiles`; `initializePersistence`
  no duplica).
- `migrateProfileToMultisport`: idempotente (devuelve el mismo objeto si ya hay `sportProfiles`).

## 14.6 Riesgos de pérdida/corrupción

- **Import destructivo** (clear + bulkPut) sin transacción de rollback salvo backup opcional.
- **`ExportData` no incluye** `activeSessions`, `reminders` ni `meta` → tras import, la
  sesión activa y los recordatorios quedan inconsistentes (Observación).
- **`profiles` = primera fila**: si hubiera varias, se usa una arbitraria.
- **`contentVersion`** sellado pero no usado para invalidar nada más allá de registrarlo.

## 14.7 Offline

Offline por diseño: bundle + IndexedDB. Sin red en runtime. Web sin IndexedDB → degradación
tolerante (`status='unavailable'`, features usan `useRepositoriesOrNull`).

---

# 15. Componentes reutilizables y sistema visual

## 15.1 Inventario

| Componente | Ubicación | Uso | Reutilizable en nuevas features |
| --- | --- | --- | --- |
| `Select` | `components/ui` | selects nativos estilizados | Sí |
| `NumberInput` | `components/ui` | input numérico que deja vaciar | Sí (obligatorio para números) |
| `SectionTitle` | `components/ui` | `<h2>` para orden de encabezados | Sí |
| `LanguageSwitcher` | `components/ui` | cambio de idioma | Sí |
| `BrandMark` | `components/ui` | logo + tagline | Sí |
| `PagePlaceholder` | `components/ui` | **no usado** | — (placeholder) |
| `EmptyState` | `components/feedback` | **no usado** | Sí (vacíos inlined hoy) |
| `ErrorBoundary`/`ErrorState`/`RouteErrorPage`/`NotFoundPage` | `components/feedback` | manejo de errores | Sí |
| `SafetyBanner` | `components/feedback` | banner de estado de recomendación | Sí (dominio-aware) |
| `ProgressRing`/`LevelMeter`/`Sparkline`/`DailyBars` | `components/charts` | visualizaciones SVG | Sí |
| `PageTransition`/`Stagger`/`variants` | `components/motion` | animación | Sí |
| `PlayerTimer`/`PlayerControls` | `features/player` | reproductor | Reutilizados por respiración |
| `SessionSummary` | `features/player` | ratings post-sesión | Específico de sesión |

## 15.2 Patrón de diseño interno

- **Tokens semánticos** de Tailwind/HeroUI (`bg-background`, `text-foreground`, `bg-surface`,
  `text-muted`, `bg-accent`, `border-border`, `border-field-border`) sobre tokens HeroUI v3 en
  `oklch` (sin `!important`), marca **dark-only** (`docs/BRAND.md`).
- Acento = menta; secundario editorial = lavanda (`brand-secondary`, `@theme inline`).
- Semántica de color: `danger`=detener, `warning`=modificar, `success`=completado; nunca solo color.

## 15.3 Inconsistencias

- `EmptyState`/`PagePlaceholder` sin usar mientras los vacíos se inlined por página
  (duplicación de patrón).
- Iconos `FlameIcon`, `BoltIcon`, `BreatheIcon` exportados sin uso.
- `components/charts/DailyBars` y `feedback/SafetyBanner` importan tipos de dominio → no son
  100 % «puros» (frontera difusa con lo que dice `ARCHITECTURE.md`).
- El estado vacío/carga no es uniforme: varias páginas devuelven `null` mientras cargan.

---

# 16. Validaciones, límites y seguridad funcional

## 16.1 Validaciones de inputs

- **Contenido** (build): ver §9/§10 y reglas del validador (slugs/ids únicos, dosis válida,
  `es` obligatorio + traducciones ca/en, lenguaje prohibido, referencias por id, duración
  1–60 min, ≥15 ejercicios, etc.).
- **Check-in:** minutos 5–90 (formulario); banderas rojas desde lista cerrada `RED_FLAGS`.
- **Onboarding:** validación por paso (deporte con frecuencia ≥1, ≥1 día activo, ≥1 objetivo,
  duración 5–60 min).
- **Respiración:** fases 1–60 s, retenciones 0–60 s, ciclo ≤ 120 s, ciclos 1–120.
- **Constructor de rutina:** nombre e items no vacíos.
- **Export/import:** app/versión validados en `normalizeImportBundle`.
- **Números:** `NumberInput` permite vaciar y restaura último válido al salir.

## 16.2 Límites de parámetros

- Duración de rutina generada: `[4, min(available, preferred)]` con topes contextuales.
- Ejercicios por rutina generada: 3–8.
- Alternativas: máx 2.
- Descanso entre series: 5/10/15/20 s (default 5).
- `maxRoutineMinutes` de contenido: 60.

## 16.3 Reglas de exclusión por dolor/readiness

- **Banderas rojas** (`BLOCKING_PAIN_FLAGS`) → `stop`, sin rutina, mensaje de seguridad.
- **Dolor ≥5 (escala 0–10)** o **fatiga >8** → `red` → `stop`.
- **Dolor 3–4** o **fatiga 7–8** → `amber` → `modify` (volumen ×0.6, excluye excéntrico).
- **Agujetas** (`domsRegions`) → excluye `eccentric` (y variantes).
- **Noche sin actividad** → excluye `eccentric` y `loaded-rom`.
- **Carga reciente excéntrica** en regiones objetivo → excluye `eccentric`.
- **Reglas del deporte** (`preSessionRules`): p. ej. combate inminente excluye `pnf`+`eccentric`;
  senderismo excluye `eccentric` siempre.
- **Restricciones** por región → filtro duro (sin UI de creación).

## 16.4 Stop conditions

Bandera roja, semáforo rojo. También paradas **de ejercicio** declaradas en contenido
(`stopSignals`), mostradas en detalle/reproductor.

## 16.5 Tratamiento de errores

- `ErrorBoundary` global + `RouteErrorPage` por ruta + `ErrorState` con reintento.
- Persistencia tolerante (`.catch` en toda escritura; `useRepositoriesOrNull`).
- `reconcileReminders` **nunca lanza**.
- Web sin IndexedDB → degradación.

## 16.6 Qué impide y qué debería impedir

**Impide:** prescribir rutina con bandera roja o semáforo rojo; mezclar métodos excluidos;
usar equipo no disponible; tocar regiones restringidas.

**Debería impedir pero no lo hace (Observación):**
- **Marcar una sesión como «completada» cuando no lo está**: al completar, `buildLog` marca
  **todos** los items como `completedSets = sets` y `skipped = false`, sin reflejar saltos
  reales. El `SessionLog` no registra fielmente lo ejecutado.
- **Crear restricciones** sin motivo estructurado (no hay UI; el tipo exige `reason` string).
- **Datos médicos en `notes`**: `SessionLog.notes` existe (texto libre) y la analítica los
  evita, pero nada impide guardar PHI en notas (no hay UI de notas hoy).
- **Importar un export de otro usuario** sin confirmación más allá del backup opcional.

---

# 17. Accesibilidad, rendimiento y calidad de UX

## 17.1 Accesibilidad (verificado por código)

- axe (`a11y.test.tsx`) sin violaciones en pantallas clave (color-contrast desactivado en
  happy-dom → **Observación: el contraste real no se testea**).
- `SectionTitle` fuerza `<h2>` para no romper el orden de encabezados (evita `Card.Title` → `<h3>`).
- `ProgressRing`/`LevelMeter` con `role="img"`/`role="meter"` y texto alternativo.
- `DailyBars` usa `figure`/`figcaption`.
- Targets táctiles ≥44px por convención (AGENTS) y botones grandes en el reproductor.
- `aria-live` en el reproductor solo al cambiar de ejercicio.
- `MotionConfig reducedMotion="user"` y `useReducedMotion` en el orbe de respiración.

## 17.2 Responsive / dark mode

- Mobile-first 360–430 px; safe areas con `--app-safe-*`.
- **Dark-only efectivo**: `ThemeProvider` usa HeroUI `useTheme('dark')`; `setTheme` existe pero
  **ningún componente lo consume** (Observación). `AppSettings.theme` se persiste como `'dark'`
  y no hay control de UI.

## 17.3 Estados vacíos / carga / error

- Vacíos: la mayoría inlined (textos i18n), algunos componentes reutilizables sin usar.
- Carga: varias páginas devuelven `null` mientras cargan (sin skeleton).
- Error: boundary global + por ruta.

## 17.4 Performance / hotspots

- **Reproductor**: `setInterval` de 200 ms solo mientras corre; auto-avance por `setTimeout`;
  feedback por cambio de paso. Persistencia en cada cambio de estado + `visibilitychange`.
- **Listas pesadas**: biblioteca filtra 94 ejercicios en memoria (trivial); historial y
  tendencias cargan todos los registros (sin paginación) — **riesgo** si el historial crece.
- **`TodayPage`** recalcula la recomendación en render (función pura, sobre catálogo de 94).
- **Code splitting** por vendor groups en Vite.
- Sin `React.memo` explícito en listas grandes (biblioteca), pero volúmenes pequeños hoy.

## 17.5 Offline / discoverability

- Offline-first total. Navegación inferior de 6 pestañas con iconos + labels; activo resaltado
  con `layoutId`. La recomendación y el porqué son descubribles; **la gestión de datos y la
  analítica no son accesibles** desde ningún sitio (no hay entrada de menú).

---

# 18. Testing y calidad de ingeniería

## 18.1 Tests existentes (38 ficheros, `src/tests`)

**Dominio/puro:** `recommendation`, `multisport-recommendation`, `recommendation-context`,
`daily-plan`, `player-machine`, `active-session`, `prescription`, `readiness`, `checkin`,
`progress-metrics`, `progression`, `routine-duration`, `breathing-patterns`,
`breathing-metrics`, `reminders`, `sports`, `localized`, `locales`, `i18n-keys`, `analytics`,
`content`.

**UI/integración:** `onboarding`, `onboarding-model`, `today`, `recommendation-view`,
`routine-builder`, `progress`, `profile-reminders`, `breathing`, `shell`, `number-input`,
`player-controls`, `keep-awake`, `a11y`.

**Persistencia:** `persistence`, `export-import`, `breathing-persistence`.

## 18.2 Cobertura y áreas

- Cobertura V8 sobre `src/domain` y `src/application`: ~86 % sentencias / ~90 % líneas /
  ~76 % ramas (según `docs/TESTING.md`). **Sin umbrales bloqueantes.**
- Áreas bien cubiertas: motor, player, métricas, persistencia/migraciones, i18n, onboarding.

## 18.3 Áreas críticas no cubiertas

- **`usePlayer`** como hook de integración (se testea la máquina, no el hook completo).
- **`planDay` vs `TodayPage`**: se testean por separado pero no su equivalencia.
- **UI de respiración a fondo** (parcial en `breathing.test.tsx`).
- **E2E / dispositivo**: Playwright citado en auditoría pero **no instalado**; pruebas en
  emulador/dispositivo documentadas como pendientes.
- **Accesibilidad de contraste real** (desactivado en happy-dom).
- **Migración 004 con datos reales** más allá de `persistence.test.ts`.
- **Analítica** (sink en memoria) sin test de integración con eventos de UI más allá de `analytics.test.ts`.

## 18.4 Calidad de tipado

- `strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `noUnusedLocals/Parameters`.
- **Sin `any`, `as any`, `@ts-ignore`, `@ts-expect-error` ni `eslint-disable` en `src`**
  (verificado por grep; solo aparecen en tests si acaso, y no se encontraron).
- Tipos de dominio exhaustivos (unions cerrados).
- Locales i18n tipados contra `en`.

## 18.5 Scripts de calidad

`typecheck` (`tsc -b`), `lint` (oxlint), `format:check`, `test`, `test:coverage`,
`content:validate`; el `build` encadena `tsc -b && content:validate && vite build`.

---

# 19. Deuda técnica y problemas detectados

Priorizada por severidad (S1 alta, S2 media, S3 baja).

| # | Descripción | Impacto | Sev | Área | Dirección de mejora |
| --- | --- | --- | --- | --- | --- |
| 1 | `SessionLog` marca **todo** como completado al terminar (no refleja saltos/series reales) | Métricas de adherencia/compliance/progresión falsamente óptimas | S1 | Modelo de datos / Player | Registrar `completedSets`/`skipped` reales por paso |
| 2 | **Sin multimedia de ejercicios** (0/94) | Comprensión de la técnica depende de texto/enlaces externos | S1 | Contenido / UX | Añadir SVG/imagen/vídeo propio o curado |
| 3 | **Sin UI de export/import ni gestión de datos** | El usuario no puede respaldar/restaurar; el servicio existe sin usar | S1 | Producto / Persistencia | Pantalla de datos en Ajustes |
| 4 | **Readiness regional no recogida** (`energy/recovery/stiffnessByRegion/sorenessByRegion`) | El scoring regional se degrada a valores fijos | S2 | Check-in / Motor | Ampliar el formulario o el modelo |
| 5 | **Sin UI de restricciones** (repo leído, nunca escrito) | Filtro duro inutilizable | S2 | Producto / Dominio | UI en perfil o check-in |
| 6 | **Campos de dominio muertos** (`preferredGoal`, `moment`, `targetRegions` casi, `preferenceAndAdherence=1`) | Confusión y falsa sensación de personalización | S2 | Motor | Usarlos o eliminarlos |
| 7 | **`level/seasonPhase/dominantSide/nextSessionAt` sin uso en el motor** | Personalización por nivel/temporada aspiracional | S2 | Motor / Perfil | Integrar en scoring o retirar del modelo |
| 8 | **Hardcodes fuera de la política** (topes de minutos, constantes de scoring, `nightHourEnd` duplicado) | Cambiar la política no cambia todo | S2 | Motor | Mover a `policy.ts` |
| 9 | **`ExportData` omite `activeSessions`/`reminders`/`meta`** | Inconsistencia tras importar | S2 | Persistencia | Incluirlos o documentar exclusión |
| 10 | **Tema claro/system no operativo** (`setTheme` sin consumidores) | `AppSettings.theme` es decorativo | S2 | UI / Ajustes | Wire del toggle o eliminar el campo |
| 11 | **Analítica sin vista ni persistencia** | Los eventos se pierden al recargar; no hay valor | S2 | Observabilidad | Persistir y/o mostrar agregados |
| 12 | **`CustomRoutine.name` solo `es`** | Rutinas propias no localizadas | S3 | i18n / Modelo | Usar `LocalizedText` |
| 13 | **Duplicidad de check-in sintético** (`TodayPage` vs `planDay`) | Riesgo de divergencia | S3 | Dominio / UI | Un único helper |
| 14 | **Ejercicios casi-duplicados** (7 parejas) | Catálogo inflado, filtros confusos | S3 | Contenido | Consolidar ids/aliases |
| 15 | **Rutinas con solape** (`pre-crossfit-8` vs `pre-crossfit`, morning/night dobles) | Confusión editorial | S3 | Contenido | Consolidar |
| 16 | **Deriva de documentación** (AGENTS/CHANGELOG vs 94/40/11) | Contexto erróneo para agentes/equipo | S2 | Docs | Actualizar cifras |
| 17 | **`EmptyState`/`PagePlaceholder` sin usar; iconos huérfanos** | Código muerto | S3 | Componentes | Usar o borrar |
| 18 | **Sin E2E ni pruebas en dispositivo** | Riesgo en WebView/Android | S2 | Testing | Instalar Playwright / matriz de dispositivos |
| 19 | **Sin paginación en historial/tendencias** | Degradación con uso prolongado | S3 | Performance | Paginar/agregar |
| 20 | **Contraste real no testeado** (axe con color-contrast off) | Riesgo de accesibilidad real | S3 | a11y | Activar contraste en un entorno real |
| 21 | **`usePlayer` monolítico** | Difícil de mantener/testear | S3 | Arquitectura | Extraer efectos |
| 22 | **Analítica/consentimiento en estado de módulo** | No inyectable; difícil de testear | S3 | Arquitectura | Pasar por contexto/servicio |
| 23 | **Escalabilidad de contenido manual** (94 ejercicios a mano) | Coste de mantenimiento | S3 | Contenido | Pipeline/plantillas ya existe (`defineExercise`) |

---

# 20. Oportunidades para una futura mejora profunda

> Sin rediseñar aún: direcciones posibles a investigar en la segunda fase.

1. **Personalización real por deporte/contexto**: usar `level`, `seasonPhase`, `nextSessionAt`,
   `dominantSide` en el scoring; introducir periodización (pre/in/off-season).
2. **Explicabilidad de segundo nivel**: explicar *por qué este ejercicio* (trazas de scoring),
   no solo el semáforo y la duración; alternativas por objetivo, no por solapamiento.
3. **Tracking fiel**: registrar series/saltos reales, RPE por ejercicio, adherencia honesta;
   habilitar analítica de progresión basada en datos reales.
4. **Generalización multideporte**: completar `defaultPlanIds` propios por familia; `customName`
   en el motor; demandas por variante.
5. **Evaluación y progreso**: llevar evaluaciones al onboarding; tendencias con significado;
   correlación check-in ↔ resultado.
6. **Nuevos tipos de planes**: bloques, mesociclos, periodización, deload; planes de
   temporada; adaptación por carga acumulada.
7. **Respiración guiada**: recordatorios específicos, más presets, biofeedback (si se captura),
   export de presets.
8. **Arquitectura del recomendador**: política completamente centralizada; property-based
   testing; separar señal de decisión; catálogo de reglas más declarativo.
9. **Accesibilidad/rendimiento/observabilidad**: contraste real, skeletons, paginación,
   telemetría opt-in persistida y visible.
10. **Datos adicionales útiles a capturar**: sueño/estrés (opcional), RPE, carga de la sesión
    real, contexto del ciclo menstrual (si aplica y con consentimiento), historial de lesiones,
    equipo real disponible por día.
11. **Multimedia y accesibilidad cognitiva**: SVG/imágenes de técnica, modo audio, vídeo curado.
12. **Gestión de datos**: export/import UI, borrado selectivo/total, backup automático,
    import no destructivo.
13. **Modelo de contenido**: media obligatoria opcional, `alternatives` pobladas,
    consolidación de duplicados, más evaluaciones ligadas a deportes.
14. **Internacionalización**: localizar rutinas propias; revisar `ca`/`en` de los textos
    generados (`GENERIC_STOP_SIGNALS`).
15. **iOS**: si algún día entra, reutilizar Capacitor con adaptadores equivalentes.

---

# 21. Preguntas abiertas

Preguntas que **no** se pueden resolver solo con el código:

1. ¿La prioridad de producto es **profundidad** (más personalización/inteligencia) o
   **amplitud** (más deportes/contenido)?
2. ¿Se quiere **evidencia real** (papers) detrás de los pesos y las reglas, o se acepta
   «consenso experto» etiquetado?
3. ¿Se planea **multiusuario/cuentas/sync**, o el local-first de un solo usuario es definitivo?
4. ¿El destino sigue siendo **solo Android**, o iOS es una meta?
5. ¿La **multimedia** es prioritaria y con qué licencia/fuente (propia vs curada vs enlazada)?
6. ¿La **analítica** debe ser local visible, exportable, o remota (con consentimiento)?
7. ¿Se quiere un **tema claro** real o la marca es intencionadamente dark-only?
8. ¿Se busca **integración con wearables/Apple Health/Google Fit** o captura manual?
9. ¿La app debe **guiar técnica en vivo** (vídeo/animación) o es un complemento de movilidad?
10. ¿Cuál es la política de **contenido clínico** más allá del lenguaje prohibido (revisión
    editorial, comité, referencias)?
11. ¿Se quiere **E2E automatizado** en CI y pruebas en dispositivo antes de cada release?
12. ¿Cuál es el **modelo de negocio/licencia** (si lo hay) y cómo afecta al contenido externo?
13. ¿Se desea **modo entrenador/entrenadora** o perfiles compartidos?
14. ¿Qué se considera «éxito» del motor: adherencia, mejora de rango, percepción de utilidad?

---

# Anexo — Rutas, símbolos y puntos clave

## A.1 Rutas de proyecto clave

- App/composición: `src/main.tsx`, `src/app/App.tsx`, `src/app/providers/AppProviders.tsx`
- Router: `src/app/router/routes.tsx`, `src/app/router/router.tsx`
- Shell/nav: `src/app/layout/AppShell.tsx`, `src/app/layout/BottomNav.tsx`
- Persistencia: `src/app/providers/PersistenceProvider.tsx`, `src/app/providers/persistence.ts`,
  `src/infrastructure/persistence/{initialize.ts,createRepositories.ts}`,
  `src/infrastructure/persistence/dexie/{db.ts,repositories.ts,export-import.ts}`
- Contenido: `src/content/content-manifest.ts`, `src/content/validation.ts`,
  `src/content/exercises/index.ts`, `src/content/exercises/defineExercise.ts`,
  `src/content/routines/routines.ts`, `src/content/routines/multisport-plans.ts`,
  `src/content/routines/definePlan.ts`, `src/content/assessments/assessments.ts`,
  `src/content/sources/sources.ts`, `scripts/validate-content.ts`
- Dominio: `src/domain/**` (ver §13)
- Features: `src/features/**` (ver §4)
- Componentes: `src/components/{ui,feedback,charts,motion}`
- Hooks: `src/hooks/{useProfile,useFavorites,useAnalytics,useReminders}.ts`
- Lib: `src/lib/{id,time}.ts`
- Estilos: `src/styles/globals.css`, `src/styles/lliure-theme.css`
- Tests: `src/tests/**`, `src/tests/setup.ts`
- Docs: `docs/{ARCHITECTURE,AUDIT,BRAND,CONTENT_GUIDE,EXERCISES,RELEASE_ANDROID,SPORTS,TESTING}.md`,
  `docs/adr/0001…0022`, `context/guia-movilidad.md`

## A.2 Componentes clave

`TodayPage`, `CheckInForm`, `CheckInSummary`, `RecommendationView`, `OnboardingPage`,
`RoutinesPage`, `RoutineDetailPage`, `RoutineBuilderPage`, `ExercisesPage`,
`ExerciseDetailPage`, `PlayerPage`, `PlayerControls`, `PlayerTimer`, `SessionSummary`,
`BreathingPage`, `BreathingSessionPage`, `BreathingOrb`, `BreathingCustomForm`,
`BreathingEvolution`, `ProgressPage`, `TrendsSection`, `AssessmentSection`,
`ProgressionSection`, `FollowUpSection`, `ProfilePage`, `RemindersSection`, `SafetyBanner`,
`ProgressRing`, `LevelMeter`, `Sparkline`, `DailyBars`, `Select`, `NumberInput`, `SectionTitle`.

## A.3 Hooks clave

`usePlayer`, `useBreathingPlayer`, `useBreathingData`, `useKeepAwake`, `useStartSession`,
`useStartBreathing`, `useProfile`, `useFavorites`, `useAnalytics`, `useReminders`,
`useRepositories`/`useRepositoriesOrNull`/`useProfile` (persistence), `useAppTheme`.

## A.4 Stores/servicios clave

Repositorios: `exercises`, `routines`, `sessions`, `checkIns`, `assessments`, `profile`,
`settings`, `favorites`, `restrictions`, `activeSession`, `reminders`, `breathing`,
`exportImport` (`createRepositories.ts`). Servicios: `normalizeImportBundle`,
`reconcileReminders`/`requestReminderPermission`. Infra: `createNotificationScheduler`,
`localAnalyticsSink`, `vibrate`, `keepScreenOn`, `beep`.

## A.5 Tipos centrales

`UserProfile`, `UserSportProfile`, `WeeklyPlan`, `DailyCheckIn`, `SessionLog`,
`CompletedSessionItem`, `AssessmentResult`, `CustomRoutine`, `Favorite`, `Restriction`,
`AppSettings`, `Reminder`, `Exercise`, `Prescription`, `RoutineTemplate`, `RoutineItem`,
`PlayerPlan`/`PlayerState`/`PlayerStep`, `Recommendation`/`GeneratedRoutine`, `SportProfile`,
`BreathPattern`/`BreathingPlan`/`BreathingSessionLog`, `AnalyticsEvent`, `ContentManifest`.

## A.6 Utilidades

`newId` (`lib/id`), `nowIso`/`nowEpochMs` (`lib/time`), `estimatePrescriptionSeconds`
(`domain/exercise/prescription`), `estimateRoutineMinutes` (`domain/routine/duration`),
`levelToScore`/`scoreToLevel`/`dayKey`/`dailyCheckIns`/`checkInForDay` (`domain/session/checkin`),
`weeklyAdherence`/`minutesByRegion`/`minutesByMethod`/`checkInTrend` (`domain/progress/metrics`),
`sportWeight`/`combineSportDemands`/`topRegions`/`sportForActivity` (`domain/sports/normalize`),
`localize`/`localizeList` (`domain/shared/localized`).

## A.7 Catálogos

`src/domain/sports/catalog.ts` (36 deportes), `src/content/exercises/**` (94),
`src/content/routines/**` (40), `src/content/assessments/assessments.ts` (11),
`src/content/sources/sources.ts` (0), `src/domain/breathing/patterns.ts`
(`FIXED_BREATHING_PRESETS`), `src/domain/safety/{pain,types}.ts` (banderas).

## A.8 Migraciones

`MIGRATIONS` en `src/infrastructure/persistence/dexie/db.ts`:
`001_initial`, `002_active_session`, `003_reminders`, `004_multisport_profile`, `005_breathing`.
`migrateProfileToMultisport` en `src/domain/sports/migrate.ts`.
Export schema: `EXPORT_SCHEMA_VERSION = 2` (`src/application/ports/export-import.ts`).

## A.9 Tests relevantes

Motor: `recommendation.test.ts`, `multisport-recommendation.test.ts`,
`recommendation-context.test.ts`, `daily-plan.test.ts`. Player: `player-machine.test.ts`,
`active-session.test.ts`. Persistencia: `persistence.test.ts`, `export-import.test.ts`,
`breathing-persistence.test.ts`. Progreso: `progress-metrics.test.ts`, `progression.test.ts`.
Contenido: `content.test.ts`. i18n: `locales.test.ts`, `i18n-keys.test.ts`. a11y: `a11y.test.tsx`.

## A.10 Assets de ejercicios

**Ninguno** en `media`. `public/` contiene logos/iconos de marca (`lliure-icon.svg`,
`lliure-icon-square.svg`, `lliure-symbol.svg`, `manifest.webmanifest`). Los 21 ejercicios con
`externalResources` enlazan vídeos/artículos externos (no redistribuidos).

## A.11 Seeds/fixtures

- **No hay seeds de datos de usuario.** `src/tests/setup.ts` configura matchers y stubs;
  los tests usan `fake-indexeddb` y repositorios reales.
- El contenido estático actúa como «seed» de catálogo (bundle, no IndexedDB).

## A.12 Posibles puntos de entrada del algoritmo

- **Principal (Hoy):** `TodayPage` → `generateRecommendation` (`src/domain/recommendation/engine.ts`).
- **Alternativo (plan del día):** `planDay` (`src/domain/planning/daily-plan.ts`).
- **Configuración:** `DEFAULT_RECOMMENDATION_POLICY` (`recommendation/policy.ts`),
  `DEFAULT_SCORING_WEIGHTS` (`recommendation/weights.ts`),
  `DEFAULT_SAFETY_POLICY` (`safety/types.ts`),
  `sportCatalog` (`sports/catalog.ts`).
- **Contexto:** `buildRecommendationContext` (`recommendation/context.ts`),
  `buildRegionalReadiness`, `inferMoment`.

---

*Fin del documento. Toda afirmación se apoya en rutas y símbolos citados; lo no verificable
está marcado como observación, hipótesis o pregunta abierta.*
