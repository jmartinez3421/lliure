# ADR 0027 — Motor de recomendación v2: pipeline explícito, traza y señales ampliadas

- **Estado:** aceptado
- **Fecha:** 2026-10-10

## Contexto

El motor era determinista y explicable, pero tenía **constantes dispersas** (topes de
minutos, pesos de scoring, hora de noche) fuera de la política, **señales declaradas sin
uso** (nivel por deporte, fase de temporada, tolerancia histórica) y **sin traza de scoring
estructurada**. Además, `planDay` y Hoy construían check-ins sintéticos por separado.

## Decisión

1. **Política centralizada** (`DEFAULT_RECOMMENDATION_POLICY` **v3.0.0**): todas las
   constantes viven en la política (topes, umbrales, pesos de ajuste, factores de
   nivel/temporada, tolerancia). El motor no duplica números.
2. **Pipeline explícito** documentado en el código: gates de seguridad → objetivo →
   demanda → elegibilidad → scoring → dosificación → composición → alternativas →
   explicación.
3. **Señales integradas**: nivel del deporte principal (`levelVolumeFactors`), fase de
   temporada (`seasonVolumeFactors`), **tolerancia histórica** (ejercicios saltados de
   forma recurrente → penalización en el scoring) y exclusión de los **duplicados
   documentados** (`duplicateOf`) del pool.
4. **Traza explicable** (`CandidateTrace`): cada candidato expone `eligible`,
   `exclusionReasons` y `contributions` (`signal`, `delta`, `reasonKey`, `evidenceLevel`).
   No se muestran números al usuario; las razones siguen siendo **claves i18n**.
5. **Composición contextual**: los items se ordenan por **fase de sesión** según el
   momento (RAMP en preentreno, baja activación de noche, etc.).
6. **Unificación**: `planDay` y Hoy comparten `baselineCheckIn` (`session/checkin.ts`).

## Consecuencias

- Misma entrada + política → misma salida (test de determinismo).
- Cada recomendación tiene razones, exclusiones y traza.
- Invariantes verificados: sin duplicados, sin regiones restringidas, equipo disponible,
  duración acotada.
- **Golden tests versionados** para perfiles representativos.
- **Pendiente:** mostrar la traza en la UI (explicabilidad avanzada), property-based con
  `fast-check`, diversidad/ancillas más finas y alternativas guiadas por objetivo.
