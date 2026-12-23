# ADR 0040 — Lliure 2.0: navegación de 4 destinos y entrada simplificada

- Estado: aceptado
- Fecha: 2026-12-23
- Sustituye: la navegación de cinco destinos (punto 4) y el botón de check-in (punto 7) del ADR 0039
- Plan: `docs/superpowers/plans/2026-12-23-floki-fase-1-shell.md`

## Contexto

La 1.x pedía nueve pasos antes de la primera sesión y repartía el contenido entre cinco
destinos. Lliure 2.0 busca abrir la app y entrenar en un toque. El asistente largo era,
además, el único sitio donde editar agenda, material, zonas sensibles y nivel, y cada
edición sobrescribía los ajustes.

## Decisión

1. **Cuatro destinos** en la cápsula de 64 px. `activeNavId` (`src/app/layout/nav-items.ts`)
   decide el activo, también en pantallas de detalle.

   | Destino | Ruta | Incluye |
   | --- | --- | --- |
   | Senda | `/` | Sesión de hoy y check-in |
   | Calma | `/wellness` | Respiración guiada |
   | Explorar | `/explore?tab=routines\|programs\|exercises` | Biblioteca y botón «Crear» |
   | Guarida | `/den` | Semana, `/progress`, `/settings`, `/data` |

2. **Las rutas de la 1.x redirigen** (`/today`, `/breathe`, `/profile`, `/routines`,
   `/programs`, `/exercises`). Los detalles y constructores conservan su ruta.
3. **Onboarding de tres pasos** (objetivo, minutos, deportes opcionales). El aviso
   educativo sigue siendo obligatorio, dentro del primer paso.
4. **El asistente completo pasa a editor de perfil** (`/settings/profile`). Conserva `id` y
   `onboardingCompletedAt`, no toca `AppSettings` y admite un perfil sin deportes ni agenda.
5. **Sin agenda no hay «descanso»**: `hasTrainingSchedule` evita anteponer recuperación al
   objetivo elegido. El objetivo semanal por defecto es `DEFAULT_WEEKLY_GOAL` (3 sesiones).
6. **Check-in de un toque** (`src/domain/session/quick-checkin.ts`): *A tope*, *Oxidado* y
   *Fundido* guardan un `DailyCheckIn` normal. *Molestia puntual* abre el formulario, porque
   el motor necesita zona, intensidad y señales de alarma. Si el check-in del día ya guarda
   dolor, alarmas o detalle por zonas, ningún chip lo sobrescribe: se abre el formulario.

## Consecuencias

- Sin cambios en el motor ni en el esquema Dexie.
- El repositorio de ajustes y el export comparten `toAppSettings`
  (`settings-mapper.ts`). Antes, el objetivo semanal, las horas de silencio, los
  recordatorios desactivados y el movimiento reducido se guardaban pero se perdían al leer.
- Calma y Guarida muestran solo lo que existe; meditaciones, logros y tienda llegan en las
  fases 3, 6 y 7 del plan maestro.
