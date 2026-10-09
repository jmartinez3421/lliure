import type { AnalyticsSink } from '@/application/ports/analytics'
import {
  sanitizeAnalyticsEvent,
  type AnalyticsEvent,
} from '@/domain/analytics/events'

/**
 * Sumidero de analítica **local**: guarda eventos saneados en memoria y no hace
 * red. Es offline-first y no expone texto libre. Sustituible por un backend
 * detrás del mismo puerto si algún día se decide.
 */
const events: AnalyticsEvent[] = []

export const localAnalyticsSink: AnalyticsSink = {
  track(event) {
    const safe = sanitizeAnalyticsEvent(event)
    if (!safe) return
    events.push(safe)
    if (import.meta.env?.DEV) {
      // En desarrollo se registra para poder depurar; nunca en producción.
      console.debug('[analytics]', safe)
    }
  },
}

/** Eventos registrados (para depuración y tests). */
export function recordedAnalyticsEvents(): AnalyticsEvent[] {
  return [...events]
}

export function clearAnalyticsEvents(): void {
  events.length = 0
}
