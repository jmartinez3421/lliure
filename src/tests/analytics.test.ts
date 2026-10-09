import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import {
  sanitizeAnalyticsEvent,
  type AnalyticsEvent,
} from '@/domain/analytics/events'
import {
  clearAnalyticsEvents,
  localAnalyticsSink,
  recordedAnalyticsEvents,
} from '@/infrastructure/analytics'
import { setAnalyticsConsent, useAnalytics } from '@/hooks/useAnalytics'

afterEach(() => {
  clearAnalyticsEvents()
  setAnalyticsConsent(false)
})

describe('analytics sanitisation', () => {
  it('keeps bounded numeric and enum payloads', () => {
    const event: AnalyticsEvent = {
      name: 'routine_completed',
      minutes: 12,
    }
    expect(sanitizeAnalyticsEvent(event)).toEqual(event)
  })

  it('strips unexpectedly long strings', () => {
    const leaked = {
      name: 'routine_started',
      source: 'this-is-a-very-long-free-text-value-that-should-be-removed',
      minutes: 10,
    } as unknown as AnalyticsEvent
    const sanitized = sanitizeAnalyticsEvent(leaked) as Record<string, unknown>
    expect(sanitized.source).toBeUndefined()
    expect(sanitized.minutes).toBe(10)
  })

  it('does not mutate the original event', () => {
    const event: AnalyticsEvent = { name: 'reason_opened' }
    sanitizeAnalyticsEvent(event)
    expect(event).toEqual({ name: 'reason_opened' })
  })
})

describe('analytics sink', () => {
  it('records sanitised events', () => {
    localAnalyticsSink.track({ name: 'duration_chosen', minutes: 15 })
    expect(recordedAnalyticsEvents()).toEqual([
      { name: 'duration_chosen', minutes: 15 },
    ])
  })
})

describe('analytics consent gating', () => {
  it('is off by default and can be enabled', () => {
    setAnalyticsConsent(false)
    const { result } = renderHook(() => useAnalytics())

    result.current({ name: 'reason_opened' })
    expect(recordedAnalyticsEvents()).toHaveLength(0)

    setAnalyticsConsent(true)
    result.current({ name: 'reason_opened' })
    expect(recordedAnalyticsEvents()).toHaveLength(1)
  })
})
