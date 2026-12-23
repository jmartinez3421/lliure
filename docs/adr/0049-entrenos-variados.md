# ADR 0049 — Entrenos variados: núcleo estable, accesorios que rotan y rutinas honestas

- **Estado:** aceptado
- **Fecha:** 2026-12-23
- **Amplía:** ADR 0012, 0027, 0028, 0035 y 0036

## Contexto

Se auditaron las 45 rutinas y se simuló el generador 28 días seguidos con 21 perfiles
(deportes, niveles, material, 5–30 min, dolor, energía baja, agenda y programa), haciendo
cada día la sesión propuesta.

- **Generador:** sin agenda ni programa, proponía **la misma sesión todos los días**. La
  señal de novedad pesaba 0,035 puntos y miraba zonas y métodos, no ejercicios; se elegían
  los N primeros por puntuación, así que además se amontonaba una sola zona.
- **Duración:** 34 de 45 rutinas se alejaban de lo que declaraban («Quince minutos» eran
  4,4). Las sesiones generadas contaban un descanso por lado y el prescrito, pero el
  reproductor descansa una vez por serie y con el valor del perfil (5 s): pedir 20 minutos
  daba unos 11.
- **Seguridad y sentido:** el nivel no limitaba la técnica ni cambiaba la dosis (2 × 0,85
  redondeaba a 2). Un corredor principiante recibía saltos y frenadas a diario. La dominada
  escapular no pedía barra. Las rutinas de biblioteca no bajaban la dosis en ámbar.
- **Programas:** un calentamiento (RAMP) hacía de sesión en seis de ocho y la semana de
  descarga no llegaba nunca (`deloadAfterWeeks` igual a la duración).

## Decisión

### Motor (política 3.3.0 → 4.0.0)

1. **Núcleo + accesorios** (`rotation.ts`). El núcleo son hasta 5 ejercicios del objetivo:
   entran 3 por sesión y vuelven a las 48 h. Los demás se penalizan según los días desde la
   última vez (ventana de 5). Solo cuenta lo hecho; lo saltado, no.
2. **Sin azar.** La variedad sale del historial y de un turno por fecha (`dailyTurn`), que
   mueve los accesorios aunque ayer no se entrenara. Mismo día y mismos datos, misma sesión.
3. **Composición por bloques** (`compose.ts`): preparar, trabajar y soltar, según el momento.
   Cada elección descuenta lo que se parece a lo ya elegido. Como mucho un ejercicio de
   impacto, uno de respiración y dos excéntricos por sesión.
4. **Más filtros de seguridad**, ninguno menos: complejidad máxima por nivel (sin nivel
   declarado, el de principiante), 48 h entre impactos, sin gestos balísticos en precaución,
   de noche o al recuperar, y gestos deportivos solo para quien practica ese deporte.
5. **Dosis real.** `scalePrescription` reparte el ajuste entre series y repeticiones. La
   dosis lleva el descanso del perfil, el que usa el reproductor. Si falta tiempo se añaden
   series, no más ejercicios.
6. **Rutinas de biblioteca:** gana la más específica del deporte, descansan 6 días, se
   reducen en ámbar y, con dolor o precaución, no se usan las que llevan bloques genéricos.
7. **«Ajustar» manda:** `focusGoal` y los minutos elegidos se imponen a la agenda y a la
   duración habitual (siguen los topes de noche, día doble e inminencia).

### Contenido (1.5.0 → 1.6.0)

- Las 45 rutinas se reescriben con los mismos ids: duración real, orden de fases, material
  declarado y sin variantes duplicadas. Los bloques que ya eran ejercicios pasan a serlo.
- Cinco rutinas nuevas donde la guía marca una prioridad sin sesión propia: pie y tobillo,
  rodilla, tronco, zona torácica y aterrizajes.
- Dos variantes de «rodilla a la pared» se marcan con `duplicateOf`. Se corrige el material
  de cuatro ejercicios y la dosis de las respiraciones, que duraban 20–24 s.
- Los programas de seis semanas pasan a 3 + 2 + 1 de descarga. `legacyRoutineIds` mantiene el
  progreso de quien ya estaba inscrito.
- `content:validate` rompe el build si una rutina miente en duración o material, usa un
  duplicado o comparte más del 45 % de los ejercicios con otra.

## Resultado

Media de los 21 perfiles, medida con los pasos reales del reproductor (descanso de 5 s):

| Métrica (28 días)                             | Antes | Después |
| --------------------------------------------- | ----: | ------: |
| Ejercicios distintos                          |   8,8 |    41,8 |
| Ejercicios distintos por semana               |   8,4 |    35,5 |
| Sesiones distintas                            |   2,1 |    23,0 |
| Repetido respecto al día anterior             |  81 % |     1 % |
| Máximo de días en 7 con el mismo ejercicio    |   6,8 |     3,9 |
| Regiones por semana (de 8)                    |   3,4 |     6,8 |
| Patrones de movimiento por semana             |   4,5 |     8,6 |
| Cuota de la zona dominante en la sesión       |  73 % |    41 % |
| Tiempo real frente al pedido                  |  56 % |    89 % |

En ámbar o con poca energía el tiempo se queda en el 56 % a propósito: es la reducción de
volumen de la guía (30–50 %).

| Rutinas                                       | Antes | Después |
| --------------------------------------------- | ----: | ------: |
| Con duración falsa                            | 34/45 |    0/50 |
| Con material sin declarar                     | 18/45 |    0/50 |
| Usos de variantes duplicadas                  |    25 |       0 |
| Mayor parecido entre dos rutinas              |  0,67 |    0,40 |
| Ejercicios que no salían en ninguna           |    16 |       1 |

## Consecuencias

- `recommendation-variety.test.ts` simula cuatro semanas con siete perfiles y fija mínimos
  de variedad, núcleo, tiempo e impacto. `routine-quality.test.ts` cubre las reglas nuevas.
- Cambian a propósito tres casos golden y dos pruebas de duración (el descanso por lado).
- Con más ejercicios distintos hay más técnica que aprender; por eso el núcleo se repite.
- Los umbrales son decisiones de producto, no clínicas. Conviene que un profesional revise
  las dosis y el trabajo sobre zonas con dolor leve, que se sigue permitiendo sin impacto.
- **Pendiente:** el descanso por defecto (5 s) es corto para trabajo de fuerza. Se respeta el
  ajuste del usuario; usar el prescrito sería otra decisión.
