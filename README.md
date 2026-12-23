# Lliure

Aplicación de movilidad, calentamiento y calma que se adapta a decenas de deportes
(fuerza, resistencia, equipo, raqueta, combate, montaña, etc.), con Floki, un lobo que
hace los ejercicios contigo.
Mobile-first, offline-first y de uso personal, preparada para crecer. Empaquetable
como app Android con Capacitor.

> Aplicación **educativa, no diagnóstica**. No ofrece diagnóstico, rehabilitación ni
> garantías de prevención de lesiones.

El contexto de producto y las reglas de dosis, seguridad, lenguaje y evidencia están en
[`context/guia-movilidad.md`](context/guia-movilidad.md). Es la fuente de verdad del
contenido y de las decisiones funcionales.

Contenido validado en build (**v1.5.0**): **118 ejercicios**, **45 rutinas**, **11 evaluaciones**
y **5 programas de varias semanas**, en español, catalán e inglés; y un catálogo dirigido
por datos de **~36 deportes**. Además, **118 animaciones** y **13 prácticas de Calma**.
Persistencia Dexie **v15** con export/import y gestión en `/data`.

## Estado — 2.0 sin publicar

`package.json` sigue en 1.2.5 hasta el lanzamiento.

- **Navegación** (ADR 0040): Senda, Calma, Explorar y Guarida; onboarding de tres pasos y
  check-in de un toque.
- **Juego** (ADR 0041, 0042 y 0046): XP, niveles, racha con escudos, misiones, insignias y
  armería. Todo se deriva del historial; solo se guardan las decisiones.
- **Floki** (ADR 0043 y 0044): un dibujo articulado y una animación por ejercicio.
- **Calma** (ADR 0045): respiraciones, meditaciones y temporizador sin conexión. Evidencia y
  límites en [`docs/WELLNESS_RESEARCH.md`](docs/WELLNESS_RESEARCH.md).
- **Cierre** (ADR 0047): recordatorios con la voz de Floki y limpieza.

## Historia — hasta 1.2.5

### MVP (Fases 0–13)

- **Fase 0 — Auditoría**: completada.
- **Fase 1 — Bootstrap**: completada. Shell oscuro, navegación de 6 secciones, routing,
  i18n (es/ca/en), tests y plataforma Android.
- **Fase 2 — Dominio y contenido**: completada. Dominio tipado (`strict`), política de
  seguridad, ejercicios/rutinas/evaluaciones validados en build y biblioteca respaldada
  por contenido.
- **Fase 3 — Persistencia**: completada. Puertos de repositorio, adaptador Dexie,
  migraciones forward-only y export/import JSON con backup.
- **Fase 4 — Onboarding**: completada. Wizard editable y prefillable, selección
  multideporte con búsqueda y familias, validación por paso y plan inicial explicable.
- **Fase 5 — Hoy/recomendador**: completada. Check-in rápido, semáforo de seguridad y
  motor determinista, multideporte y explicable (con alternativas y exclusiones).
- **Fase 6 — Player**: completada. Reproductor con máquina de estados, temporizador por
  timestamps, lados/sustitución y persistencia/restauración de la sesión activa.
- **Fase 7 — Biblioteca y rutinas**: completada. Búsqueda/filtros y detalle de ejercicios,
  favoritos, rutinas plantilla y propias, y constructor con dosis/duración.
- **Fase 8 — Progreso**: completada. Adherencia, volumen, evaluaciones con tendencias y
  seguimiento a 24 h.
- **Fase 9 — Recordatorios**: completada. Recordatorios locales con permiso al activar.
- **Fase 10 — Calidad nativa**: completada. Splash/status/teclado, botón atrás, háptica,
  offline y artefactos Android.
- **Fase 11 — Endurecimiento**: completada. Accesibilidad con axe, cobertura y revisión
  editorial del contenido (lenguaje prohibido).
- **Fase 12 — Multideporte**: completada. Catálogo dirigido por datos (~36 deportes),
  demandas por región/capacidad, selección multideporte con migración idempotente,
  copy genérico, planes universales y por familia, y motor multideporte con scoring
  configurable y tests exhaustivos. Ver [`docs/SPORTS.md`](docs/SPORTS.md).
- **Fase 13 — Contexto, progresión y privacidad**: completada. Contexto de
  recomendación con readiness por región (rigidez/agujetas) y banderas de dolor
  tipadas; editor de perfil por deporte (prioridad, nivel, temporada, lado, próxima
  sesión); filtros de biblioteca por deporte/capacidad/acción/fase/impacto y
  alternativas; progresión de una sola variable con respuesta a 24 h y checklist;
  evaluaciones sugeridas por deporte; y analítica **local opt-in** sin datos
  sensibles (ADR 0021).

### Evolución posterior al MVP

Roadmap documentado en [`docs/BASELINE.md`](docs/BASELINE.md) y en los ADR (`docs/adr/`).

- **Integridad del registro de sesión** (ADR 0023): el reproductor registra la ejecución
  real (serie/lado/tiempo) y las métricas usan el volumen realmente completado; migración
  Dexie **v6**.
- **Check-in de baja fricción y restricciones** (ADR 0024): check-in en dos niveles y
  restricciones temporales por zona (`avoid`/`reduce`, con caducidad); migración Dexie
  **v7**.
- **Tema, estados defensivos y Hoy más claro** (ADR 0025): tema `dark`/`light`/`system`
  con contraste AA verificado por test, esqueletos de carga y una sola acción primaria en
  Hoy.
- **Higiene del catálogo** (ADR 0026): duplicados documentados (`Exercise.duplicateOf`),
  validadores de grafo en `content:validate` y [`docs/CATALOG.md`](docs/CATALOG.md)
  autogenerado (protegido por test).
- **Motor de recomendación v2** (ADR 0027): política centralizada (v3.0.0), traza de
  scoring (`CandidateTrace`), señales de nivel/temporada/tolerancia y composición ordenada
  por fase de sesión.
- **Programas de varias semanas** (ADR 0028): contenido `TrainingProgram`, dominio puro y
  pantalla `/programs`; inscripción en la tabla `programs` (Dexie **v8**).
- **Evaluaciones y progreso útil** (ADR 0029): métricas separadas de planificado/ejecutado/
  tolerancia/utilidad, tendencias que no mezclan versiones de protocolo e insights
  descriptivos.
- **Adherencia y recordatorios** (ADR 0030): objetivo semanal flexible, constancia
  compasiva, resumen con una acción y recordatorios con franja de silencio; migración
  Dexie **v9**.
- **Respiración integrada** (ADR 0031): sesión de respiración restaurable tras
  background/cierre (tabla `activeBreathing`, Dexie **v10**), aviso de parada y animación
  opcional.
- **Gestión y portabilidad de datos** (ADR 0032): pantalla `/data` para exportar
  (JSON/CSV), previsualizar e importar (reemplazar/fusionar), borrar por categoría y reset
  total; validación antes de escribir.
- **Analítica local** (ADR 0033): `AnalyticsProvider` con consentimiento **off por
  defecto**, eventos saneados en `analyticsEvents` (Dexie **v11**) e informe de diagnóstico
  sin datos personales.
- **Accesibilidad, rendimiento y robustez** (ADR 0034): code-splitting por ruta,
  movimiento reducido persistido (`AppSettings.reducedMotion`, Dexie **v12**) y prueba de
  robustez con 1.500 sesiones.
- **Sensibilidad y filtro de dolor** (ADR 0035): la rigidez general prioriza movilidad y la
  fatiga modera desde el nivel 4; las zonas con dolor excluyen ese día los ejercicios
  balísticos/de impacto sin dejar de trabajarlas de forma suave.

### Novedades de 1.2.0

- **Instrucciones a un toque**: en los resúmenes de rutina (Hoy y detalle) cada ejercicio
  abre un diálogo con instrucciones, errores frecuentes y señales de parada.
- **Cambios bajo demanda**: la recomendación muestra «Ver cambios» respecto al cálculo
  anterior (`diffRecommendations`).
- **Programa activo en Hoy** y **complemento** del foco del programa en la rutina diaria;
  **recalcular** la rutina desde Hoy con confirmación.

Detalle cronológico en [`CHANGELOG.md`](CHANGELOG.md).

## Stack

React 19 · TypeScript estricto · Vite 8 (Rolldown) · Tailwind CSS v4 · HeroUI v3 ·
React Router v8 · i18next (español, catalán, inglés) · Dexie (IndexedDB) · Capacitor 8
(Android). Gestor de paquetes: **Bun**.

## Comandos

```bash
bun install             # instalar dependencias
bun run dev             # servidor de desarrollo en http://localhost:3000 (0.0.0.0)
bun run build           # tsc -b && content:validate && vite build (falla si hay errores)
bun run preview         # sirve dist/
bun run typecheck       # solo comprobación de tipos (tsc -b)
bun run lint            # oxlint (bun run lint:fix para autofix)
bun run format          # prettier --write .
bun run format:check    # comprueba el formato sin escribir
bun run test            # vitest run
bun run test:coverage   # cobertura de dominio/aplicación (V8)
bun run content:validate # valida el contenido (rompe el build si hay errores)
bun run content:docs    # regenera docs/CATALOG.md desde src/content
bun run baseline        # typecheck + lint + format:check + contenido + cobertura + build
bun run cap:sync        # build + sincronizar con el proyecto Android
bun run android:open    # abrir el proyecto en Android Studio
```

Empaquetado Android: `bun run android:run|debug|release` y `bun run android:clean`.
Gradle exige **JDK 21** (Capacitor 8); los scripts `android:*` lo resuelven solos
(`scripts/android.ts`), también en Windows. Ver [`docs/RELEASE_ANDROID.md`](docs/RELEASE_ANDROID.md).

## Internacionalización

Español (`es`, por defecto), catalán (`ca`) e inglés (`en`). La elección se guarda en
`localStorage` (`lliure.lang`). Los locales están tipados contra la base inglesa en
`src/app/i18n/locales/`, de modo que una clave que falte o sobre rompe el typecheck. El
**contenido** (ejercicios, rutinas, evaluaciones y programas) también está en los tres
idiomas y `content:validate` exige las tres.

## Documentación

- [`docs/AUDIT.md`](docs/AUDIT.md) — auditoría, alcance y plan por fases.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — capas, dependencias y flujos.
- [`docs/SPORTS.md`](docs/SPORTS.md) — catálogo de deportes, demandas y planes.
- [`docs/CATALOG.md`](docs/CATALOG.md) — catálogo autogenerado (ejercicios/rutinas/evaluaciones/programas).
- [`docs/EXERCISES.md`](docs/EXERCISES.md) — índice legible de ejercicios.
- [`docs/BRAND.md`](docs/BRAND.md) — identidad, tokens y reglas de aplicación.
- [`docs/CONTENT_GUIDE.md`](docs/CONTENT_GUIDE.md) — cómo editar y validar el contenido.
- [`docs/WELLNESS_RESEARCH.md`](docs/WELLNESS_RESEARCH.md) — base y límites de las prácticas de Calma.
- [`docs/TESTING.md`](docs/TESTING.md) — cómo se ejecutan y organizan los tests.
- [`docs/RELEASE_ANDROID.md`](docs/RELEASE_ANDROID.md) — build y firma Android.
- [`docs/BASELINE.md`](docs/BASELINE.md) — línea base reproducible y matriz de estado por módulo.
- [`docs/PRODUCT_KPIS.md`](docs/PRODUCT_KPIS.md) — KPIs locales y éxito del recomendador.
- [`docs/adr/`](docs/adr/) — decisiones de arquitectura (ADR).
- [`CHANGELOG.md`](CHANGELOG.md) — historial de versiones.

## Plan de fases

**MVP**: 0. Auditoría · 1. Bootstrap · 2. Dominio y contenido · 3. Persistencia ·
4. Onboarding · 5. Hoy/recomendador · 6. Player · 7. Biblioteca y rutinas · 8. Progreso ·
9. Recordatorios · 10. Calidad nativa · 11. Endurecimiento · 12. Multideporte ·
13. Contexto, progresión y privacidad.

**Evolución posterior al MVP** (roadmap en [`docs/BASELINE.md`](docs/BASELINE.md)):
integridad del registro · check-in y restricciones · tema y estados · higiene del catálogo ·
motor v2 · programas · progreso útil · adherencia · respiración · datos y privacidad ·
analítica local · accesibilidad/rendimiento · sensibilidad y filtro de dolor.
