# ADR 0046 — Bucle de juego: Senda, celebraciones y Guarida

- Estado: aceptado
- Fecha: 2026-12-23
- Amplía: ADR 0040, 0042, 0043 y 0045
- Origen: Fase 7 de `docs/plan_maestro_lliure_2_0_floki.md`

## Decisión

1. **Floki comenta con criterio.** `flokiLine` (dominio) elige la frase de lo más importante
   a lo más ligero: dolor, lo hecho hoy, escudo gastado, energía, racha y hora. Con dolor no
   bromea y nunca reprocha una ausencia.
2. **Dos tarjetas en Senda**: movimiento (con la XP de completarlo) y Calma, propuesta por
   `suggestCalm` según el momento. Nunca se sugiere por defecto una práctica que retenga el
   aire. Sigue habiendo una sola acción primaria: empezar la rutina.
3. **La recompensa es una resta.** `practiceRewards` compara el resumen con y sin la
   práctica, así la celebración no puede decir algo distinto de Senda o la Guarida. Sirve
   aunque la práctica no se haya guardado aún.
4. **Celebración única** (`src/features/gamification/Celebration.tsx`) para movimiento y
   Calma: XP, nivel, racha, insignias nuevas y misiones para recoger allí mismo. Si no se
   hizo nada, lo dice sin fingir una victoria.
5. **Armería con prueba en vivo.** Tocar un artículo se lo pone a Floki sin gastar;
   comprarlo lo deja puesto. Todo se paga con cristales.
6. **Vitrina** ordenada por lo conseguido y lo que está más cerca.

## Consecuencias

- `useGamification` concentra las decisiones (recoger, comprar, equipar): se ven al momento
  y se deshacen si no se pueden guardar.
- Los títulos de la Calma sugerida se repiten en los idiomas para no cargar las
  meditaciones en Senda; un test comprueba que coinciden con el catálogo.
