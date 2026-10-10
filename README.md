# Lliure

Aplicación de movilidad, calentamiento y trabajo complementario que se adapta a
decenas de deportes (fuerza, resistencia, equipo, raqueta, combate, montaña, etc.).
Mobile-first, offline-first y de uso personal, preparada para crecer. Empaquetable
como app Android con Capacitor.

> Aplicación **educativa, no diagnóstica**. No ofrece diagnóstico, rehabilitación ni
> garantías de prevención de lesiones.

El contexto de producto y las reglas de dosis, seguridad, lenguaje y evidencia están en
[`context/guia-movilidad.md`](context/guia-movilidad.md). Es la fuente de verdad del
contenido y de las decisiones funcionales.

## Estado — 1.1.0 (multideporte)

- **Fase 0 — Auditoría**: completada.
- **Fase 1 — Bootstrap**: completada. Shell oscuro, navegación de 6 secciones, routing,
  i18n (es/ca/en), tests y plataforma Android.
- **Fase 2 — Dominio y contenido**: completada. Dominio tipado (`strict`), política de
  seguridad, ejercicios/rutinas/evaluaciones validados en build y biblioteca respaldada
  por contenido.
- **Fase 3 — Persistencia**: completada. Puertos de repositorio, adaptador Dexie,
  migraciones forward-only y export/import JSON con backup (esquema Dexie v5).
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

## Stack

React 19 · TypeScript estricto · Vite 8 (Rolldown) · Tailwind CSS v4 · HeroUI v3 ·
React Router v8 · i18next (español, catalán, inglés) · Dexie (IndexedDB) · Capacitor 8
(Android). Gestor de paquetes: **Bun**.

## Comandos

```bash
bun install            # instalar dependencias
bun run dev            # servidor de desarrollo en http://localhost:3000 (0.0.0.0)
bun run build          # tsc -b && vite build (falla si hay errores de tipo)
bun run preview        # sirve dist/
bun run typecheck      # solo comprobación de tipos
bun run lint           # oxlint
bun run format         # prettier --write .
bun run test           # vitest run
bun run test:coverage  # cobertura de dominio/aplicación (V8)
bun run content:validate # valida el contenido (rompe el build si hay errores)
bun run cap:sync       # build + sincronizar con el proyecto Android
bun run android:open   # abrir el proyecto en Android Studio
```

En Windows, `bun run android:debug` debe usar `gradlew.bat` en lugar de `./gradlew`.

## Internacionalización

Español (`es`, por defecto), catalán (`ca`) e inglés (`en`). La elección se guarda en
`localStorage` (`lliure.lang`). Los locales están tipados contra la base inglesa en
`src/app/i18n/locales/`, de modo que una clave que falte o sobre rompe el typecheck. El
**contenido** (ejercicios, rutinas y evaluaciones) también está en los tres idiomas y
`content:validate` exige las tres.

## Documentación

- [`docs/AUDIT.md`](docs/AUDIT.md) — auditoría, alcance y plan por fases.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — capas, dependencias y flujos.
- [`docs/SPORTS.md`](docs/SPORTS.md) — catálogo de deportes, demandas y planes.
- [`docs/BRAND.md`](docs/BRAND.md) — identidad, tokens y reglas de aplicación.
- [`docs/CONTENT_GUIDE.md`](docs/CONTENT_GUIDE.md) — cómo editar y validar el contenido.
- [`docs/TESTING.md`](docs/TESTING.md) — cómo se ejecutan y organizan los tests.
- [`docs/RELEASE_ANDROID.md`](docs/RELEASE_ANDROID.md) — build y firma Android.
- [`docs/BASELINE.md`](docs/BASELINE.md) — línea base reproducible y matriz de estado por módulo.
- [`docs/PRODUCT_KPIS.md`](docs/PRODUCT_KPIS.md) — KPIs locales y éxito del recomendador.
- [`docs/adr/`](docs/adr/) — decisiones de arquitectura (ADR).

## Plan de fases

0. Auditoría · 1. Bootstrap · 2. Dominio y contenido · 3. Persistencia · 4. Onboarding ·
   5. Hoy/recomendador · 6. Player · 7. Biblioteca y rutinas · 8. Progreso ·
   9. Recordatorios · 10. Calidad nativa · 11. Endurecimiento · 12. Multideporte ·
   13. Contexto, progresión y privacidad.
