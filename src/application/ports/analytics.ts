import type {
  AnalyticsEvent,
  StoredAnalyticsEvent,
} from '@/domain/analytics/events'

/** Puerto de analítica. La app decide el consentimiento antes de llamar. */
export interface AnalyticsSink {
  track(event: AnalyticsEvent): void
}

/** Persistencia local de eventos mínimos (solo con consentimiento). */
export interface AnalyticsRepository {
  list(): Promise<StoredAnalyticsEvent[]>
  add(record: StoredAnalyticsEvent): Promise<void>
  clear(): Promise<void>
}
