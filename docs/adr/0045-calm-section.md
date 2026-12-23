# ADR 0045 — Calma: un solo motor para respirar, meditar y estar en silencio

- Estado: aceptado
- Fecha: 2026-12-23
- Sustituye: ADR 0022 y 0031 (reproductor de respiración y respiración activa)
- Origen: Fase 6 de `docs/plan_maestro_lliure_2_0_floki.md`

## Decisión

1. **Todo es una línea temporal.** `src/domain/wellness/timeline.ts` convierte una
   respiración, una meditación o un temporizador en tramos con indicación, fase o campana.
   Las meditaciones se estiran repartiendo el tiempo por peso; en silencios largos entran
   recordatorios breves.
2. **Trece protocolos** en `src/content/wellness`, con sus textos en `es`/`ca`/`en`.
   `content:validate` comprueba idiomas, frases prohibidas y que cada duración ofrecida
   quepa. No entran en el arranque de la app.
3. **Reloj por marcas de tiempo** (`player.ts`). El avance se guarda cada 5 s, en pausa y
   al salir. Una práctica a medias se retoma **en pausa**: nadie medita con la app cerrada.
4. **Sonido sintetizado** (`src/infrastructure/audio`): cuenco, avisos de fase y brisa con
   Web Audio, sin archivos.
5. **Voz solo donde existe.** El WebView de Android no ofrece `speechSynthesis`; allí la
   opción no aparece y las indicaciones se leen en pantalla. Tenerla en Android exige un
   plugin nativo de voz.
6. **Historial**: las prácticas nuevas van a `wellnessLogs`; las antiguas siguen en
   `breathingSessions` y `calmLogs` las une. Abandonar antes de 30 s no deja registro.
7. **Dexie v15** (`015_unified_wellness`) retira `activeBreathing`, que solo guardaba una
   respiración a medias. `/breathe` y `/breathe/session` redirigen a `/wellness`.
8. **Avisos de seguridad** en cada práctica; los de retención solo donde se retiene.

## Consecuencias

- El preset «Relajación 4-2-6» ya no está en la lista: se puede crear en «Tu propio ritmo».
- Fundamentación y límites de la evidencia en `docs/WELLNESS_RESEARCH.md`.
