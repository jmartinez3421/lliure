import { Button, Card } from '@heroui/react'
import { useState } from 'react'
import { StaggerItem, StaggerList } from '@/components/motion/Stagger'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { useTranslation } from 'react-i18next'
import { SafetyBanner } from '@/components/feedback/SafetyBanner'
import { exercisesById } from '@/content'
import type {
  GeneratedRoutine,
  Recommendation,
} from '@/domain/recommendation/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { useAnalytics } from '@/hooks/useAnalytics'
import { formatPrescription } from '@/lib/prescription'

type RecommendationViewProps = {
  recommendation: Recommendation
  onStart?: (routine: GeneratedRoutine) => void
}

export function RecommendationView({
  recommendation,
  onStart,
}: RecommendationViewProps) {
  const { t, i18n } = useTranslation()
  const track = useAnalytics()
  const [showReasons, setShowReasons] = useState(false)
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const primary = recommendation.primary

  return (
    <div className="flex flex-col gap-3">
      {recommendation.status !== 'ready' || recommendation.safetyMessageKey ? (
        <SafetyBanner
          status={recommendation.status}
          messageKey={recommendation.safetyMessageKey}
        />
      ) : null}

      {primary ? (
        <Card className="bg-gradient-surface">
          <Card.Header>
            <SectionTitle>{t(primary.titleKey)}</SectionTitle>
            <Card.Description>
              {t('recommendation.minutes', {
                count: primary.estimatedMinutes,
              })}
            </Card.Description>
          </Card.Header>
          <Card.Content>
            <StaggerList className="flex flex-col gap-2 text-sm">
              {primary.items.map((item) => {
                if (item.kind === 'label') {
                  return (
                    <StaggerItem key={item.label.es}>
                      {localize(item.label, locale)}
                    </StaggerItem>
                  )
                }
                const exercise = exercisesById.get(item.exerciseId)
                return (
                  <StaggerItem
                    key={item.exerciseId}
                    className="flex justify-between gap-3"
                  >
                    <span>
                      {exercise
                        ? localize(exercise.name, locale)
                        : item.exerciseId}
                    </span>
                    <span className="shrink-0 text-muted">
                      {formatPrescription(item.prescription, t)}
                    </span>
                  </StaggerItem>
                )
              })}
            </StaggerList>
            {onStart ? (
              <div className="mt-4">
                <Button variant="primary" onPress={() => onStart(primary)}>
                  {t('recommendation.start')}
                </Button>
              </div>
            ) : null}
          </Card.Content>
        </Card>
      ) : (
        <p className="text-sm text-muted">{t('recommendation.empty')}</p>
      )}

      {recommendation.alternatives.length > 0 ? (
        <div>
          <p className="text-sm font-medium">
            {t('recommendation.alternatives')}
          </p>
          <ul className="mt-2 flex flex-col gap-2">
            {recommendation.alternatives.map((alternative) => (
              <li
                key={alternative.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm text-foreground">
                    {t(alternative.titleKey)}
                  </p>
                  <span className="text-xs text-muted">
                    {t('recommendation.minutes', {
                      count: alternative.estimatedMinutes,
                    })}
                  </span>
                </div>
                {onStart ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onPress={() => onStart(alternative)}
                  >
                    {t('recommendation.start')}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {recommendation.reasons.length > 0 ? (
        <div>
          <Button
            size="sm"
            variant="tertiary"
            onPress={() => {
              if (!showReasons) track({ name: 'reason_opened' })
              setShowReasons((current) => !current)
            }}
          >
            {t('recommendation.why')}
          </Button>
          {showReasons ? (
            <ul className="mt-1 list-disc pl-5 text-xs text-muted">
              {recommendation.reasons.map((reason) => (
                <li key={reason.key}>{t(reason.key, reason.params)}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {recommendation.excludedMethods.length > 0 ? (
        <div>
          <p className="text-sm font-medium">{t('recommendation.excluded')}</p>
          <ul className="mt-1 list-disc pl-5 text-xs text-muted">
            {recommendation.excludedMethods.map((entry) => (
              <li key={entry.method}>
                {t(`enums.methods.${entry.method}`)}: {t(entry.reasonKey)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
