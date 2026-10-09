import { useTranslation } from 'react-i18next'
import type { RecommendationStatus } from '@/domain/recommendation/types'

type SafetyBannerProps = {
  status: RecommendationStatus
  messageKey?: string
}

const STATUS_CLASSES: Record<RecommendationStatus, string> = {
  ready: 'border-accent/50 bg-accent-soft',
  modify: 'border-warning/50 bg-warning-soft',
  stop: 'border-danger/60 bg-danger-soft',
}

export function SafetyBanner({ status, messageKey }: SafetyBannerProps) {
  const { t } = useTranslation()

  return (
    <div
      role="status"
      className={['rounded-md border p-3 text-sm', STATUS_CLASSES[status]].join(
        ' ',
      )}
    >
      <p className="font-medium">{t(`recommendation.status.${status}`)}</p>
      {messageKey ? <p className="mt-1 text-muted">{t(messageKey)}</p> : null}
    </div>
  )
}
