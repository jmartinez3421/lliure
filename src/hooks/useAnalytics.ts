import { useContext } from 'react'
import { AnalyticsContext } from '@/app/providers/analytics'
import type { AnalyticsEvent } from '@/domain/analytics/events'

function noop(): void {}

/**
 * Devuelve `track(event)` desde el `AnalyticsProvider`. Solo registra con
 * consentimiento explícito; sin proveedor (p. ej. tests sueltos) es un no-op.
 */
export function useAnalytics(): (event: AnalyticsEvent) => void {
  const context = useContext(AnalyticsContext)
  return context?.track ?? noop
}
