# ADR 0035 — Filtro suave por zona dolorida y sensibilidad ampliada del check-in

- **Estado:** aceptado
- **Fecha:** 2026-10-10

## Contexto

El check-in recoge **zonas con dolor** (`painRegions`), pero solo se usaban para **priorizar**
trabajo sobre ellas (`userNeedRegions` + rigidez regional fija) y **no** para evitar gestos de
riesgo. Marcar «rodilla» podía seguir recomendando saltos, aterrizajes o cambios de dirección
sobre esa zona. Además, algunas señales del check-in tenían poca influencia: la **rigidez
general** (`stiffness`) no alteraba la recomendación y la **fatiga** solo moderaba a partir del
nivel 5.

## Decisión

1. **Filtro suave por dolor**: cuando hay zonas con dolor marcadas, se **excluyen ese día** los
   ejercicios **balísticos/de impacto** que tocan esas zonas. Se considera balístico un
   ejercicio con `impact` `moderate`/`high`, con `movements` que incluye `jump`, o con alguna
   `action` en {`jump`, `landing`, `change-of-direction`, `sprint`, `kick`, `strike`, `throw`,
   `swing`}. El filtro **no excluye la zona**: el trabajo suave sobre ella se mantiene.
   - Motivo explicable `recommendation.reason.painFilter` y exclusión
     `recommendation.exclusion.painImpact` (claves i18n, visibles en «Por qué» y la traza).
2. **Sensibilidad ampliada** (política de recomendación **v3.2.0**, seguridad **v1.1.0**):
   - la **rigidez general** por encima de `stiffnessMobilityThreshold` prioriza movilidad /
     estiramiento (`stiffnessMobilityWeight`) y añade el motivo `recommendation.reason.stiffness`;
   - la **fatiga** modera la sesión desde el nivel 4 (`fatigue.greenMax = 4`).
3. **Cambios bajo demanda**: `diffRecommendations` (`recommendation/diff.ts`, puro) describe qué
   cambió respecto al cálculo anterior (estado, duración, ejercicios añadidos/quitados, métodos
   excluidos). En Hoy se muestra **oculto por defecto**, tras «Ver cambios».

## Consecuencias

- Marcar una zona dolorida evita el gesto de riesgo sin perder el trabajo suave de la zona.
- El filtro es **del día**: no es una restricción persistente (para eso están
  `Restriction.strategy: 'avoid'`/`'reduce'`).
- Toda la sensibilidad vive en la política versionada; ajustarla no requiere tocar el motor.
- **Pendiente:** modulación por **intensidad** de la zona (hoy la rigidez derivada del dolor es
  fija) y explicar cada cambio del diff enlazándolo con el motivo que lo provocó. El
  `planDay` proyecta con `baselineCheckIn` (sin zonas), así que el filtro no interviene ahí.
