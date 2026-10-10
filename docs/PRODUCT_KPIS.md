# KPIs de producto y éxito del recomendador (Fase 0)

Definiciones **locales, agregadas y no manipulativas**. No hay backend ni telemetría
externa: los datos viven en el dispositivo del usuario y solo se registran si este da
consentimiento explícito (opt-in, off por defecto).

## Principios

- Sin identificadores personales ni texto libre. Solo enteros, booleanos y enumeraciones.
- Sin rachas punitivas, sin culpa, sin comparaciones sociales forzadas.
- Los KPIs sirven para **entender y mejorar**, no para presionar al usuario.
- Ningún KPI se usa para afirmar prevención de lesiones ni como diagnóstico.

## Definiciones

| KPI | Definición operativa | Señal |
| --- | --- | --- |
| Activación | Onboarding completado **y** ≥ 1 sesión iniciada | `onboarding_completed` + `routine_started` |
| Tiempo hasta 1.ª rutina | Desde fin de onboarding hasta primer `routine_started` | diferencia de timestamps |
| Sesiones completadas | Sesiones con todos los items completados | `routine_completed` |
| Sesiones parciales | Sesiones con items saltados/parciales | recuento por estado |
| Abandono | Sesión no finalizada | `routine_abandoned` |
| Adherencia flexible semanal | Días activos / objetivo semanal elegido (sin castigar semanas incompletas) | agregado local |
| Utilidad percibida | Media del valor 0–10 de `usefulness_rated` | `usefulness_rated` |
| Δ rigidez/dolor pre-post | Cambio informado por el usuario (contexto, no clínico) | `postStiffness`/`postPain` |
| Sustitución por ejercicio | Tasa de `exercise_substituted` | `exercise_substituted` |
| Salto/abandono por ejercicio | Frecuencia con que se salta un ejercicio | tracking de ejecución real (Fase 1) |
| Retención local aproximada | Nº de semanas con ≥ 1 sesión (agregado, sin IDs) | derivado de sesiones |
| Uso de respiración | Sesiones completadas/parciales por modo | `breathingSessions` |

> Nota: varios de estos requieren **registro de ejecución fiel** (Fase 1) y una **vista
> local de analítica** (Fase 11). En la Fase 0 solo se **definen**; los eventos nuevos se
> implementarán más adelante. Los ya existentes están en `src/domain/analytics/events.ts`.

## Qué significa «éxito» para el recomendador

El recomendador tiene éxito cuando, de forma **medible y explicable**:

1. **Se usa con continuidad.** El usuario realiza sesiones de forma sostenida (adherencia
   flexible), sin que el volumen recomendado le resulte disuasorio.
2. **Es explicable y coherente.** Cada recomendación muestra señales, exclusiones, ajustes
   de dosis y alternativas; y no contradice las señales introducidas (dolor, tiempo, equipo,
   restricciones).
3. **Nunca viola un gate.** No recomienda regiones restringidas, métodos excluidos ni equipo
   no disponible, y respeta el tiempo disponible.

**Explícitamente NO se usa** «cero lesiones», ni probabilidad de lesión, ni ningún score
propietario, como KPI ni como promesa. La app es educativa y no diagnóstica.

## Anti-objetivos (lo que no queremos)

- Rachas que se resetean de forma punitiva.
- Notificaciones excesivas o con urgencia falsa / miedo a lesionarse.
- Métricas derivadas que parezcan clínicas o predictivas.
- Recoger datos de salud más allá de lo estrictamente útil y consentido.
