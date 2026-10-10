import type { AnalyticsSink } from '@/application/ports/analytics'
import {
  sanitizeAnalyticsEvent,
  type AnalyticsEvent,
} from '@/domain/analytics/events'

/**
 * Sumidero de analítica **en memoria** para tests. Sin estado de módulo:
 * cada llamada crea una instancia aislada.
 */
export function createMemoryAnalyticsSink(): {
  sink: AnalyticsSink
  recorded: () => AnalyticsEvent[]
  clear: () => void
} {
  const events: AnalyticsEvent[] = []
  const sink: AnalyticsSink = {
    track(event) {
      const safe = sanitizeAnalyticsEvent(event)
      if (safe) events.push(safe)
    },
  }
  return {
    sink,
    recorded: () => [...events],
    clear: () => {
      events.length = 0
    },
  }
}
