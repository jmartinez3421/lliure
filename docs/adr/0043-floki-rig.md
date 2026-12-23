# ADR 0043 — Floki: un único dibujo articulado

- Estado: aceptado; desde el ADR 0051 el dibujo es solo el respaldo de los ejercicios
- Fecha: 2026-12-23
- Origen: Fase 4 de `docs/plan_maestro_lliure_2_0_floki.md`

## Decisión

1. **Un dibujo, muchas poses.** `WolfRig` (`src/components/mascot`) pinta a Floki de perfil
   o de frente a partir de `JointAngles`. No hay SVG por ejercicio.
2. **Cinemática en un solo sitio.** `solveSkeleton` convierte ángulos en posiciones
   absolutas. Sirve para colocar huesos, anillos de zona, sombra y límites del escenario,
   así que los `<g>` son planos en vez de anidados.
3. **Los ángulos hablan de anatomía**: positivo es flexión (o separar, de frente).
   `grounded` calcula la altura para que la figura descanse en el suelo; una pose solo
   describe ángulos. `JOINT_LIMITS` fija los rangos válidos por vista.
4. **La animación no pasa por React.** `useWolfAnimation` mueve los `data-bone` con
   `applyPose`; React solo interviene al cambiar de expresión. Admite un `progress`
   externo: `breathFullness` acopla `floki-breathe-cycle` a la fase exacta.
5. **Movimiento reducido** (sistema o Ajustes): se muestra la pose `stillAt`, sin reloj.
6. **Aspecto** a semejanza de un perro real (ver `docs/BRAND.md`), con la cola enroscada: boca
   arriba necesita `tailRot` ≈ -140 para no hundirse en el suelo; sustituye al lobo gris de
   ojos menta del plan maestro. **Colores** en `globals.css` (`--floki-*`), iguales en ambos temas. El contorno es
   continuo: cada capa se pinta primero con trazo y luego rellena.
7. **Laboratorio** en `/dev/floki-lab`, solo en desarrollo. Sus textos no se traducen
   porque no llega a producción.

> La parte pura se movió a `src/domain/mascot` en el ADR 0044.

## Consecuencias

- Floki aún no aparece en la app: entra con el reproductor (Fase 5) y Senda (Fase 7).
- Los clips se prueban en 41 puntos del ciclo: ángulos posibles y figura siempre dentro
  del escenario y sobre el suelo. Los de los ejercicios heredan la misma comprobación.
