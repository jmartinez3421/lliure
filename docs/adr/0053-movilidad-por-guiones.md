# ADR 0053 — Movilidad por guiones y estiramientos del día

- **Estado:** aceptado
- **Fecha:** 2026-12-29
- **Sustituye:** la composición por bloques y el núcleo del ADR 0049
- **Amplía:** ADR 0012, 0027, 0040 y 0044
- **Diseño:** `docs/superpowers/specs/2026-12-29-movilidad-por-guiones-design.md`

## Contexto

Con «movilidad general», 10 min, Hoy daba círculos de tobillo, giros de antebrazo, bird-dog, dead bug
y un estiramiento. Cada ejercicio puntuaba por separado: había variedad, pero no una sesión. Además
priorizaba el trabajo dinámico y con carga, y Lliure es para ganar movilidad y elasticidad.

## Decisión

1. **Etiqueta `mobility`** (`content/exercises/mobility.ts`): papel, zonas finas y postura. Es la lista
   de lo que puede salir a diario; añadir un ejercicio al catálogo no lo mete en las sesiones.
2. **Zonas y guiones** (`themes.ts`, `compose.ts`): se elige una zona y se rellenan los huecos de un
   guion fijo. `range` (mover, estirar, usar, respirar), `calm` (noche o recuperación, cuerpo entero) y
   `dynamic` (hay deporte hoy: sin posturas mantenidas). Desde 14 minutos entra una segunda zona.
3. **Dosis** (`dose.ts`): minutos estirados en 7 días, por un solo lado y solo lo hecho. Es derivada, no
   se guarda. Meta de 10 min por zona grande y 6 por las pequeñas.
4. **La zona descansa un día** si protagonizó la sesión anterior y vuelve con otras posturas.
5. **Estiramientos de hoy** (`Recommendation.stretch`): una postura por zona, sin repetir la otra sesión.
6. **PNF** en una postura, desde nivel intermedio y sin dolor, precaución ni noche.
7. **Dolor:** esa zona no es protagonista ni se estira; solo movimiento suave.
8. Las rutinas de la biblioteca mandan solo cuando el deporte es inminente.

## Evidencia

- Estático y PNF ganan más rango que el dinámico (S2).
- No se vio mejora añadida a partir de ~4 min por sesión o ~10 por semana (S20). La meta por zona suma
  2–3 músculos, así que queda por debajo de ese techo a propósito.
- El estático largo justo antes de rendir puede restar (S1).
- Un consenso de expertos no respalda que estirar mejore la postura, la recuperación ni que sirva de
  prevención general (S21): los textos no lo dicen.

Repartir la dosis en 2–3 días, los pesos y los umbrales son decisiones de producto, no clínicas.

## Consecuencias

- Política 5.0.0. Cambian a propósito los casos golden, las alternativas (otras zonas) y «Ajustar».
- 18 ejercicios nuevos, cuatro rutinas de elasticidad y contenido 1.7.0. Tres bloques genéricos pasan a
  ser ejercicios.
- `mobility-engine.test.ts` fija guion, dolor, restricciones, deporte, dosis, PNF y material.
- Quien quiera fuerza la tiene en la biblioteca y los programas, no en la propuesta diaria.
- **Pendiente:** que un profesional revise dosis y textos, y mirar los clips nuevos en un móvil real.
