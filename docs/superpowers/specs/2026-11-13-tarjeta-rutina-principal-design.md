# Tarjeta de «Rutina principal» y ajustes en hoja — Diseño

Fecha: 2026-11-13
Estado: propuesto; pendiente de aprobación.

## Intención y por qué

La tarjeta de «Rutina principal» de Hoy arrastra cuatro fricciones detectadas
usando la app:

1. El chip «Tengo 5 min» duplica el camino de «Ajustar» y compite con él.
2. Al recalcular la rutina, el cajón de ajustes sigue abierto y empuja el resto
   de Hoy.
3. El CTA «Iniciar rutina» no ocupa el ancho de la tarjeta y queda desalineado
   respecto al resto de acciones.
4. Para saber qué ejercicios trae la rutina hay que abrir «¿Por qué esta
   sesión?», que es el sitio de los *motivos*, no del contenido. La usuaria
   quiere ver la lista para prepararse antes de empezar.

El objetivo es que la tarjeta diga **qué** se va a hacer y **empezar** en dos
gestos, con el detalle a un toque y sin ruido.

## Objetivos

- Quitar «Tengo 5 min» de la tarjeta; los 5 minutos siguen a un toque dentro
  de los ajustes.
- CTA a todo el ancho de la tarjeta.
- Mostrar la lista de ejercicios desde la propia tarjeta con un desplegable
  accesible, y poder abrir las instrucciones de cada uno sin salir de Hoy.
- Pasar los ajustes (duración y foco) a una hoja inferior, coherente con
  «¿Por qué?» y «Otra opción», que se cierra al aplicar.
- Resolver la redundancia «Rutina principal / Rutina principal».
- Mantener una sola acción primaria en Hoy.

## No objetivos

- Cambiar el motor de recomendación, la política ni el catálogo.
- Añadir ejercicios propios a la tarjeta: la recomendación sigue usando solo el
  catálogo de fábrica (ADR 0038).
- Reescribir la hoja «¿Por qué?»: conserva motivos, exclusiones y cambios.
- Persistir las preferencias de ajuste (duración/foco) entre visitas: siguen
  siendo estado de pantalla como hoy.
- Tocar la tarjeta de programa activo (`programIsPrimary`).
- Nuevo ADR: el cambio se apoya en ADR 0025 y ADR 0039.

## Anti-objetivos

- Duplicar la fila de ejercicio en dos implementaciones distintas (tarjeta y
  hoja).
- Introducir un componente nuevo de menú flotante para algo que es un
  desplegable en línea.
- Dejar dos listas de ejercicios abiertas a la vez y que se pisen.
- Añadir texto traducido en el dominio o hex en componentes.

## Restricciones del proyecto

- Toda cadena visible por `t()`; `es`/`ca`/`en` con el mismo juego de claves
  (los locales están tipados contra `en`).
- Mobile-first 360–430 px, objetivos táctiles ≥ 44 px, tokens semánticos.
- Una sola acción primaria en Hoy (ADR 0025) y kit único de UI (ADR 0039).
- `strict`, `verbatimModuleSyntax`, sin `enum`.

## Enfoques considerados

Se compararon tres formas de enseñar los ejercicios en la tarjeta (mockups
revisados en conversación):

### A — Tarjeta compacta + botón «Ver los N ejercicios» que despliega en línea (elegido)

La tarjeta mantiene su altura actual y añade una fila-botón; al pulsarla se
despliega la lista dentro de la propia tarjeta.

- Ventaja: conserva la tarjeta compacta, no hay navegación, el detalle aparece
  donde se pidió. Coste bajo.
- Coste: la tarjeta crece al desplegar (solo empuja los dos enlaces de texto,
  nunca el CTA).

### B — Vista previa de tres ejercicios y «ver el resto»

Tres filas siempre visibles y el resto tras un desplegable.

- Ventaja: se ve algo sin tocar nada.
- Desventaja: el CTA baja ~100 px siempre; con el desplegable aprobado, es
  altura regalada. Descartado.

### C — Sesión completa siempre visible

Todas las filas inline.

- Ventaja: cero toques.
- Desventaja: con 8–10 ejercicios el CTA se va bajo el pliegue en 360 px.
  Descartado.

Para los ajustes se comparó mantener el bloque en línea (actual) frente a una
hoja inferior. Se elige la hoja: resuelve el cierre al aplicar sin parches,
deja sitio a los cuatro tiempos y a los tres focos, y usa el mismo patrón que
las otras dos hojas de la tarjeta.

## Diseño

### 1. `RecommendationView`

Estructura final, de arriba abajo:

```
RUTINA PRINCIPAL                     (eyebrow, sin cambios)
Preparación para tu sesión            (título)
10 min · 5 ejercicios                 (descripción)
[Baloncesto] [Ajustar]                (chips)
[ Iniciar rutina ]                    (CTA, w-full)
☰ Ver los 5 ejercicios ▾              (fila-botón, desplegable)
  · lista de ejercicios (al desplegar)
¿Por qué esta sesión? · Otra opción
```

Cambios concretos:

- **Se elimina `onShortSession`** (chip «Tengo 5 min») y su clave
  `today.session.short`.
- **CTA**: `w-full` además de `min-h-12 rounded-2xl`.
- **Título**: si `primary.title` existe (rutina curada) se mantiene; si no,
  se usa `plan.routine.preSport` con actividad próxima y
  `plan.routine.recovery` sin ella. Elimina el «Rutina principal / Rutina
  principal» actual; el eyebrow sigue dando contexto.
- **Chip de minutos**: se quita el chip `availableMinutes`, que repite el
  «10 min» de la descripción. Queda la etiqueta del deporte y «Ajustar».
- **Desplegable**: `<button aria-expanded aria-controls>` + `<ul>` renderizada
  bajo demanda, sin overlay. Etiqueta cerrada
  (`today.exercises.show` con `{{count}}`) y abierta (`today.exercises.hide`).
  Se coloca **después del CTA** para que desplegar no mueva la acción primaria.
- **Filas**: nombre + `formatPrescription`, con el nombre como botón que abre
  `ExerciseInstructionsDialog` (el mismo patrón que la hoja). El estado del
  diálogo vive en `RecommendationView`.
- El desplegable **se cierra** al iniciar la sesión y al abrir una hoja.

### 2. Lista de ejercicios compartida

Se extrae de `RecommendationSheet` un componente
`src/features/today/ExerciseList.tsx`:

```tsx
<ExerciseList
  items={exerciseItems}
  onOpenExercise={(id) => setOpenExerciseId(id)}
  showSummary          // true en la hoja, false en la tarjeta
/>
```

Ambas superficies comparten resolución de nombre, dosis y fila. La hoja pasa
`showSummary`; la tarjeta no, para no crecer de más.

**Decisión (mía):** la hoja «¿Por qué?» **mantiene** su lista. Es el detalle
completo (con resumen y usada por la tarjeta de programa, que no tiene
desplegable). El texto no se duplica: se comparte el componente.

### 3. `AdjustDrawer` (nuevo)

`src/features/today/AdjustDrawer.tsx`, `Modal` con `placement="bottom"` y
`scroll="inside"`, igual que `RecommendationSheet`.

```
Ajustar la recomendación
10 min · 5 ejercicios            ← resultado en vivo
[5] [10] [15] [20]               ← duración
[Movilidad general] [Recuperación] [Fuerza en rango]
[ Hecho ]                        ← cierra la hoja
Usar mi duración habitual        ← solo si hay ajuste activo
Recalcular con mis datos         ← relee y cierra
```

- Duración y foco **se aplican en vivo** (como hoy): no hay borrador ni botón
  de confirmación. El subtítulo con el resultado en vivo existe porque la
  tarjeta queda tapada por el velo.
- «Hecho» cierra. Deslizar fuera o el backdrop también.
- «Usar mi duración habitual» limpia `minutesOverride` y `focusGoal` (hoy no
  hay forma de volver atrás salvo recargar).
- «Recalcular con mis datos» sustituye a la tarjeta de confirmación
  (`recalculateConfirm`/`Yes`/`No`): releer datos y refrescar la hora no
  escribe nada, así que no necesita confirmación. Cierra la hoja al terminar.
- «Recalcular» se mantiene como acción secundaria porque es la única vía de
  releer datos persistidos sin recargar la pantalla.

### 4. `TodayPage`

- Se borra el bloque de ajuste en línea y la tarjeta de confirmación;
  quedan `adjustOpen`, `minutesOverride`, `focusGoal` y un `resetAdjust()`.
- `recalculate()` deja de tocar `confirmingRecalc` y cierra la hoja.
- `RecommendationView` pierde `onShortSession`.
- Se retiran las claves de confirmación (`recalculateConfirm`,
  `recalculateYes`, `recalculateNo`) de es/ca/en.

### 5. Accesibilidad

- El disparador expone `aria-expanded` y `aria-controls`; el panel cerrado no
  se renderiza (no queda en el DOM ni con `display:none`).
- Objetivos táctiles: fila-botón ≥ 44 px, chips de ajuste ≥ 44 px (como hoy).
- La hoja hereda el foco y el cierre por teclado de `Modal` (ya validado por
  `a11y.test.tsx`).

## Efecto en tests

- `src/tests/recommendation-view.test.tsx`: añadir que no existe «Tengo 5 min»,
  que el CTA sigue siendo único y que el desplegable alterna
  `aria-expanded` y muestra/oculta filas.
- Nuevo `src/tests/adjust-drawer.test.tsx`: cambiar duración llama al commit,
  «Hecho» cierra, «Recalcular» cierra, y el reset limpia los ajustes.
- `a11y.test.tsx` cubre la home; revisar que el desplegable abierto no
  introduce violaciones.

## Tamaño

Cambio pequeño: dos componentes tocados (`RecommendationView`,
`RecommendationSheet`), uno nuevo (`AdjustDrawer`), uno extraído
(`ExerciseList`), el cableado en `TodayPage`, claves i18n y tests. Sin cambios
de dominio, persistencia ni contenido.
