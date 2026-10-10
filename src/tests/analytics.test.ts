import { describe, expect, it } from 'vitest'
import {
  buildDiagnosticReport,
  sanitizeAnalyticsEvent,
  summarizeAnalytics,
  type AnalyticsEvent,
  type StoredAnalyticsEvent,
} from '@/domain/analytics/events'
import { createMemoryAnalyticsSink } from '@/infrastructure/analytics'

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
  it('is an isolated memory sink (no module state)', () => {
    const first = createMemoryAnalyticsSink()
    const second = createMemoryAnalyticsSink()
    first.sink.track({ name: 'duration_chosen', minutes: 15 })
    expect(first.recorded()).toEqual([{ name: 'duration_chosen', minutes: 15 }])
    expect(second.recorded()).toHaveLength(0)
    first.clear()
    expect(first.recorded()).toHaveLength(0)
  })
})

describe('analytics summary', () => {
  it('aggregates counts, minutes and substitutions', () => {
    const stored: StoredAnalyticsEvent[] = [
      {
        id: '1',
        name: 'duration_chosen',
        at: '2026-01-01T00:00:00.000Z',
        event: { name: 'duration_chosen', minutes: 15 },
      },
      {
        id: '2',
        name: 'routine_completed',
        at: '2026-01-01T00:00:00.000Z',
        event: { name: 'routine_completed', minutes: 12 },
      },
      {
        id: '3',
        name: 'exercise_substituted',
        at: '2026-01-01T00:00:00.000Z',
        event: { name: 'exercise_substituted' },
      },
      {
        id: '4',
        name: 'usefulness_rated',
        at: '2026-01-01T00:00:00.000Z',
        event: { name: 'usefulness_rated', value: 8 },
      },
    ]
    const summary = summarizeAnalytics(stored)
    expect(summary.total).toBe(4)
    expect(summary.chosenMinutes).toBe(15)
    expect(summary.completedMinutes).toBe(12)
    expect(summary.substitutions).toBe(1)
    expect(summary.usefulnessAvg).toBe(8)
  })
})

describe('diagnostic report', () => {
  it('carries versions and aggregates but no personal data', () => {
    const report = buildDiagnosticReport({
      generatedAt: '2026-01-01T00:00:00.000Z',
      appVersion: '1.1.0',
      schemaVersion: 11,
      contentVersion: '1.3.0',
      events: [],
    })
    expect(report.app).toBe('lliure')
    expect(report.schemaVersion).toBe(11)
    const serialized = JSON.stringify(report)
    expect(serialized).not.toContain('pain')
    expect(serialized).not.toContain('notes')
  })
})
