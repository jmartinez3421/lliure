import type { AnalyticsEvent } from '@/domain/analytics/events'

/** Puerto de analítica. La app decide el consentimiento antes de llamar. */
export interface AnalyticsSink {
  track(event: AnalyticsEvent): void
}
