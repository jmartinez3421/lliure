import { useCallback, useContext, useEffect } from 'react'
import { PersistenceContext } from '@/app/providers/persistence'
import type { AnalyticsEvent } from '@/domain/analytics/events'
import { localAnalyticsSink } from '@/infrastructure/analytics'

/**
 * Consentimiento en memoria. Se inicializa desde los ajustes al montar el hook
 * y se actualiza al cambiar el interruptor de privacidad. Por defecto: off.
 */
let consent = false

export function setAnalyticsConsent(value: boolean): void {
  consent = value
}

export function isAnalyticsEnabled(): boolean {
  return consent
}

/**
 * Devuelve `track(event)` que solo registra si hay consentimiento explícito.
 * No hay red ni datos sensibles: los eventos están tipados y se sanean.
 */
export function useAnalytics(): (event: AnalyticsEvent) => void {
  const repositories = useContext(PersistenceContext)?.repositories

  useEffect(() => {
    if (!repositories) return
    let active = true
    repositories.settings
      .get()
      .then((settings) => {
        if (active) consent = settings?.analyticsConsent ?? false
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [repositories])

  return useCallback((event: AnalyticsEvent) => {
    if (!consent) return
    localAnalyticsSink.track(event)
  }, [])
}
