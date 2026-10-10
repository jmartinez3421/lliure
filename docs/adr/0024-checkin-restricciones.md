# ADR 0024 — Check-in de baja fricción y restricciones

- **Estado:** aceptado
- **Fecha:** 2026-10-10

## Contexto

El check-in recogía dolor/fatiga/rigidez, minutos, próxima actividad y zonas con
dolor/agujetas, pero **no cableaba** `energy`, `recovery`, `stiffnessByRegion` ni
`sorenessByRegion`: el motor los leía (`recommendation/context.ts`) pero la UI no
los producía. Además, no existía forma de **crear restricciones** por zona (el
`RestrictionRepository` se leía en Hoy, pero nada lo escribía) ni de caducarlas.

## Decisión

1. **Check-in en dos niveles.** Rápido (dolor, fatiga, rigidez, minutos, próxima
   actividad, zonas con dolor y señales de alarma) y **ampliado opcional**
   (energía, recuperación, rigidez y agujetas por zona). La opción «Prefiero no
   responder» omite los campos ampliados sin bloquear la recomendación.
2. **Campos cableados.** `energy`/`recovery` (1–5) y `stiffnessByRegion`/
   `sorenessByRegion` (0–5) se recogen y se usan; `domsRegions` se deriva de las
   zonas con agujetas.
3. **Energía/recuperación bajas** (≤ `lowEnergyLevel`/`lowRecoveryLevel`, en la
   política versionada) moderan la sesión (`cautious`) con el motivo
   `recommendation.reason.lowReadiness`.
4. **Restricciones CRUD** (`RestrictionsSection`, en Perfil): zona, motivo no
   clínico, estrategia (`avoid` | `reduce`) y caducidad (hoy / 3 días / 1 semana /
   personalizada / sin caducidad), con editar y borrar.
5. **Motor.** Solo se aplican restricciones **vigentes**: `avoid` excluye la
   región; `reduce` excluye los métodos que cargan mucho esa zona
   (`eccentric`, `loaded-rom`, `loaded-stretch`). Se explica con
   `recommendation.reason.restriction`.
6. **Mapa corporal accesible** (`BodyMap`/`RegionLevels`): cuadrícula de botones
   con etiqueta textual, operable por teclado y lector de pantalla, siempre
   acompañada de la lista de zonas seleccionadas. **Sin imagen**: el texto es la
   fuente de verdad (mejor accesibilidad).
7. **Migración Dexie v7** (`007_restriction_strategy`): rellena
   `strategy: 'avoid'` en las restricciones existentes. Idempotente.

## Consecuencias

- El check-in rápido mantiene **≤5 interacciones** habituales.
- El motor respeta y explica las restricciones y la readiness ampliada.
- `Restriction.strategy` es opcional con default seguro (`avoid`).
- El repositorio de restricciones pasa de solo-lectura a lectura/escritura real.
- **Pendiente:** mapa corporal ilustrado (imagen/SVG) como mejora visual sobre el
  mapa textual; integración de restricciones directamente desde el check-in.
