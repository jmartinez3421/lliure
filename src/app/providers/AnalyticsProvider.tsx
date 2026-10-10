import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import {
  sanitizeAnalyticsEvent,
  type AnalyticsEvent,
} from '@/domain/analytics/events'
import { newId } from '@/lib/id'
import { nowIso } from '@/lib/time'
import { AnalyticsContext } from './analytics'

/**
 * Analítica local opcional. El consentimiento se lee de los ajustes (off por
 * defecto) y los eventos se persisten **saneados** en IndexedDB solo si hay
 * consentimiento. Inyectable: no hay estado a nivel de módulo.
 */
export function AnalyticsProvider({ children }: { children: ReactNode }) {
  const repositories = useRepositoriesOrNull()
  const [consent, setConsent] = useState(false)

  useEffect(() => {
    if (!repositories) return
    let active = true
    repositories.settings
      .get()
      .then((settings) => {
        if (active) setConsent(settings?.analyticsConsent ?? false)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [repositories])

  const track = useCallback(
    (event: AnalyticsEvent) => {
      if (!consent || !repositories) return
      const safe = sanitizeAnalyticsEvent(event)
      if (!safe) return
      void repositories.analytics
        .add({ id: newId(), name: safe.name, at: nowIso(), event: safe })
        .catch(() => undefined)
    },
    [consent, repositories],
  )

  return (
    <AnalyticsContext.Provider value={{ consent, setConsent, track }}>
      {children}
    </AnalyticsContext.Provider>
  )
}
