import { createContext, useContext } from 'react'
import type { AnalyticsEvent } from '@/domain/analytics/events'

export type AnalyticsContextValue = {
  consent: boolean
  setConsent: (value: boolean) => void
  track: (event: AnalyticsEvent) => void
}

export const AnalyticsContext = createContext<AnalyticsContextValue | null>(
  null,
)

/** Consentimiento + gating para las vistas de ajustes/datos. */
export function useAnalyticsConsent(): {
  consent: boolean
  setConsent: (value: boolean) => void
} {
  const context = useContext(AnalyticsContext)
  return {
    consent: context?.consent ?? false,
    setConsent: context?.setConsent ?? (() => undefined),
  }
}
