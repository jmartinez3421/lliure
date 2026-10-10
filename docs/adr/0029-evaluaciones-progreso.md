# ADR 0029 — Evaluaciones y progreso útil

- **Estado:** aceptado
- **Fecha:** 2026-10-10

## Contexto

Progreso era una colección de gráficos: las evaluaciones no estaban clasificadas,
`assessmentTrends` podía **mezclar versiones** de un mismo protocolo, no se separaba
planificado/ejecutado/tolerancia, no había insights y el historial no paginaba. El paso
de evaluación del onboarding ofrecía «más tarde» **sin flujo de retorno**.

## Decisión

1. **Clasificación de evaluaciones**: `AssessmentProtocol` gana `regions`/`capacities`/
   `sports` (opcionales) y se rellenan para los 11 protocolos; la UI muestra las regiones
   observadas por cada tendencia.
2. **No mezclar versiones**: `assessmentTrends` agrupa por `protocolId` + `side` +
   `protocolVersion` (la versión forma parte de la clave).
3. **Separar señales**: `plannedSessionMinutes`/`totalPlannedMinutes` (planificado) frente
   a `sessionMinutes` (ejecutado) y `sessionTolerance` (saltos); `postSessionAverages`
   (utilidad/dolor/rigidez).
4. **Insights descriptivos** (`progressInsights`): cada uno lleva sus `data` (los valores
   que lo justifican) y una clave i18n. **No** afirma causalidad.
5. **Ventanas y paginación**: el gráfico de check-ins ofrece rango **7/30/90/todo**, con
   **agregación semanal** cuando hay más de 30 días; el historial de sesiones pagina
   («ver más»).
6. **Flujo de retorno**: si no hay evaluaciones, Progreso muestra una CTA de **evaluación
   inicial** que abre el formulario; el «más tarde» del onboarding ya no queda huérfano.

## Consecuencias

- No se comparan protocolos ni versiones distintas.
- Cada observación enlaza con los datos que la justifican.
- El progreso sigue siendo útil con historiales largos (agregación + paginación).
- **Pendiente:** anotaciones (cambios de programa, pausas, molestias), evaluación
  intermedia/final del programa, exportar el historial desde la UI y las tres tarjetas del
  dashboard (esta semana / tendencia / acción).
