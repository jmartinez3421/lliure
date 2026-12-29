# Movilidad por guiones y estiramientos del día — diseño

- Fecha: 2026-12-29
- Aprobado en conversación: enfoque 3 (guiones por zona) y la lista de ejercicios.

## Por qué

El generador de Hoy mezcla ejercicios sueltos (tobillo, antebrazo, planchas, dedos) sin hilo y
apenas estira. Lliure es para ganar **movilidad y elasticidad, no para entrenar**. La referencia
que gusta es «Noche 10 min»: posturas grandes, encadenadas y por todo el cuerpo.

## Qué queremos

1. **Movilidad de hoy**: una zona protagonista (dos si hay tiempo) con estructura: entrar en
   movimiento → posturas largas → usar el rango nuevo → respirar.
2. **Estiramientos de hoy**: tarjeta propia, solo posturas y respiración, 5/8/12 min, cuerpo entero.
3. **Dosis visible** por zona y semana.
4. Unos 18 ejercicios nuevos con animación 3D.

**No**: cargas, planchas, saltos ni fuerza de cuello o dedos en las sesiones diarias (siguen en la
biblioteca y en las rutinas a mano). **Anti-meta**: prometer salud, postura, recuperación o
prevención de lesiones.

## Evidencia y cómo se traduce

| Hallazgo | Decisión |
| --- | --- |
| Estático y PNF ganan más rango que el dinámico (Konrad 2024, S2) | Lo largo es el centro de la sesión; el dinámico abre y cierra |
| Sin mejora extra a partir de ~4 min por sesión o ~10 min por semana (Ingram 2025) | Meta semanal de 10 min por zona, contando un solo lado; la zona vuelve 2–3 días |
| Estático largo justo antes de rendir puede restar (Behm 2016, S1) | Con deporte ese día, la movilidad es solo dinámica y los estiramientos se proponen para después |
| Estirar no mejora la postura ni la recuperación ni es prevención general (Warneke 2025) | Los textos hablan de rango y sensación, nada más |

Los umbrales son decisiones de producto, no clínicas. La meta por zona suma sus 2–3 músculos: sale a
unos 3 min por músculo, dentro del margen de los estudios.

## Enfoques considerados

1. Sesiones a mano: pulidas, pero se repiten y no se adaptan.
2. Todo por puntuación: se adapta, pero es lo que da sesiones sin hilo.
3. **Guiones por zona (elegido)**: la estructura es fija y el motor rellena cada hueco con nivel,
   material, molestias, historial y minutos acumulados.

## Cómo funciona

- **Etiqueta `mobility`** en el ejercicio: `role` (`open`, `stretch`, `active`, `breathe`), `targets`
  (músculos o zonas finas) y `posture` (de pie → tumbado). Solo lo etiquetado entra en las sesiones
  diarias. `contractRelax` guarda la indicación de PNF.
- **Zonas (`theme`)**: `hips`, `legs`, `ankles`, `shoulders`, `spine`, `neck`, `full-body`.
- **Elegir zona**: objetivo, deporte, rigidez y minutos que faltan esta semana suman; haberla
  estirado ayer, tener dolor en ella o trabajarla ya en un programa restan. Sin azar.
- **De noche o con objetivo «recuperación»**: `full-body`, suave y sin PNF.
- **Con deporte ese día**: sin posturas mantenidas. Si es inminente, sigue mandando la preparación de
  la biblioteca para ese deporte.
- **Los días libres ya no fuerzan «recuperación»**: son los mejores para ganar rango.
- **PNF**: un solo ejercicio por sesión, a partir de nivel intermedio, sin dolor ni precaución.
- **Ajustar**: minutos y zona. **Otra opción**: las dos zonas siguientes.
- **Orden**: de pie, rodillas, sentado y tumbado; la respiración cierra.
- **Seguridad**: intactos los filtros de dolor, nivel, material, restricciones, agujetas y precaución;
  valen también para los estiramientos. Con «parar», no hay ninguna de las dos sesiones.

## Ejercicios nuevos

`side-childs-pose`, `supine-twist-hold`, `ninety-ninety-hold` (ya tenían animación), `pigeon-stretch`,
`frog-stretch`, `butterfly-stretch`, `lizard-stretch`, `standing-quad-stretch`,
`supine-hamstring-strap-stretch`, `half-split-stretch`, `seated-straddle-stretch`, `sphinx-stretch`,
`puppy-stretch`, `wall-pec-stretch`, `overhead-triceps-stretch`, `kneeling-toe-stretch`,
`knees-to-chest-stretch`, `standing-side-bend-stretch`.

De la lista hablada, «figura 4 tumbado» y «enhebrar la aguja» ya existían con otro nombre
(`piriformis-stretch`, `thoracic-rotation-quadruped`); entran en su lugar rodillas al pecho e
inclinación lateral de pie.

## A criterio de quien lo construye

Nombres de zona, textos de Floki, dosis exactas y reparto de huecos según los minutos.
