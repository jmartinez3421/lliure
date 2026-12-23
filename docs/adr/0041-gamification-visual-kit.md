# ADR 0041 — Tokens de juego y kit de gamificación

- Estado: aceptado
- Fecha: 2026-12-23
- Amplía: ADR 0039 (sistema visual v2)
- Origen: Fase 2 de `docs/plan_maestro_lliure_2_0_floki.md`

## Contexto

Lliure 2.0 añade racha, cristales, nivel, misiones e insignias. Necesitan color y piezas
propias sin romper la regla de un solo acento ni el contraste AA.

## Decisión

1. **Cuatro tokens** por tema: `xp-amber`, `streak-ember`, `frost-crystal` y
   `wellness-aurora`. Solo tiñen iconos, texto corto y rellenos de progreso; nunca la
   acción primaria, que sigue siendo `accent`. Se declaran en hex, como el resto del
   archivo de tema; los componentes usan las utilidades.
2. **Kit en `src/components/gamification/`**: `TactileButton`, `TopStatsBar`,
   `FlokiBubble`, `XPBar`, `QuestRow` y `BadgeCard`. Son piezas de presentación: reciben
   datos por props y no calculan XP, rachas ni premios.
3. **Relieve en la acción principal**: `TactileButton` tiene un canto sólido de 3 px que
   se hunde al pulsar. No es una sombra difusa ni un degradado. Vibra solo si el usuario
   tiene la háptica activada.
4. **Sin datos inventados**: solo `TactileButton` se usa ya (Senda y onboarding). El
   resto se coloca cuando exista el dominio de gamificación (Fase 3).
5. **Paridad comprobada**: `theme-parity.test.ts` lee el CSS y falla si la paleta de las
   pruebas se separa de él. Antes se mantenía a mano.

## Consecuencias

- Cada token de juego cumple 4,5:1 como texto sobre `background`, `surface` y
  `surface-secondary`, y 3:1 sobre el carril de progreso, en ambos temas.
- Vitest procesa `lliure-theme.css?raw`; el resto del CSS sigue desactivado en pruebas.
