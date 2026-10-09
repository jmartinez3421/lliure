import { useTranslation } from 'react-i18next'
import type { RecommendationStatus } from '@/domain/recommendation/types'

type SafetyBannerProps = {
  status: RecommendationStatus
  messageKey?: string
}

const STATUS_CLASSES: Record<RecommendationStatus, string> = {
  ready: 'border-accent/40 bg-accent/10',
  modify: 'border-amber-500/40 bg-amber-500/10',
  stop: 'border-red-500/50 bg-red-500/10',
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
      {messageKey ? (
        <p className="mt-1 text-foreground/80">{t(messageKey)}</p>
      ) : null}
    </div>
  )
}
