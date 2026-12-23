# ADR 0042 — Dominio de gamificación y Dexie v14

- Estado: aceptado
- Fecha: 2026-12-23
- Amplía: ADR 0015 (métricas derivadas), 0023 (volumen ejecutado), 0030 (adherencia
  compasiva) y 0032 (gestión de datos)
- Origen: Fase 3 de `docs/plan_maestro_lliure_2_0_floki.md`

## Decisión

1. **El juego se deriva del historial.** `gamificationSummary`
   (`src/domain/gamification/summary.ts`) calcula XP, nivel, racha, misiones e insignias.
   Editar o borrar una sesión recalcula todo.
2. **Solo se guardan decisiones**: misiones recogidas, compras y accesorios. Cada una es
   una fila de `gamificationState` con id estable (`quest:<día>:<misión>`), así que
   recoger o importar dos veces no regala cristales.
3. **Economía**

   | Concepto | Valor |
   | --- | --- |
   | XP por minuto ejecutado (movimiento o Calma) | 10, hasta 60 min por sesión |
   | Bonus Sin Saltos | +10 XP |
   | Bonus Equilibrio (movimiento y Calma el mismo día) | +25 % del día |
   | Niveles | 20; el primero pide 100 XP y cada uno 50 más (10 450 en total) |
   | Misiones | 3 al día; 5 cristales cada una, 10 la de equilibrio |
   | Escudo de Escarcha | 40 cristales, máximo 2, uno inicial |
   | Accesorios | de 60 a 200 cristales |

4. **El juego no empuja a entrenar con dolor.** Saltar un ejercicio por dolor o dificultad
   no quita el Bonus Sin Saltos, ninguna misión pide trabajar una zona concreta y más
   volumen deja de dar XP a partir de una hora.
5. **Racha con escudos**: se recorre día a día. Cada día sin práctica gasta un escudo si
   hay racha; sin escudos, la racha vuelve a empezar. Hoy nunca cuenta como fallado y
   comprar un escudo no arregla días pasados. Hace falta al menos un minuto de práctica.
6. **Calma en un solo formato**: `calmLogs` une la respiración actual
   (`breathingSessions`) con la tabla nueva `wellnessLogs`.
7. **Dexie v14** (`014_gamification_and_wellness`): `gamificationState`, `wellnessLogs` y
   `activeWellness`. Exportación **v4**; las copias v3 se siguen importando.

## Consecuencias

- Una misión completada se recoge el mismo día desde Senda; al día siguiente cambia.
- Cambiar el catálogo de misiones no altera lo recogido: cada fila guarda sus cristales.
- `wellnessLogs` y `activeWellness` no tienen escritor hasta la Fase 6. La armería, los
  accesorios y las insignias no tienen pantalla hasta la Fase 7.
- El catalán y el inglés se cargan bajo demanda (`src/app/i18n/index.ts`): el arranque
  baja de 484 a 420 kB con el dominio nuevo incluido.
