import { Button, Card } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SafetyBanner } from '@/components/feedback/SafetyBanner'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { exercisesById } from '@/content'
import type {
  GeneratedRoutine,
  Recommendation,
} from '@/domain/recommendation/types'
import type { DailyCheckIn } from '@/domain/session/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { sportCatalog, sportNameKey } from '@/domain/sports'
import { useAnalytics } from '@/hooks/useAnalytics'
import { formatPrescription } from '@/lib/prescription'

const PREVIEW_LIMIT = 4

type RecommendationViewProps = {
  recommendation: Recommendation
  onStart?: (routine: GeneratedRoutine) => void
  checkIn?: DailyCheckIn
  onAdjust?: () => void
  onRecalculate?: () => void
}

export function RecommendationView({
  recommendation,
  onStart,
  checkIn,
  onAdjust,
  onRecalculate,
}: RecommendationViewProps) {
  const { t, i18n } = useTranslation()
  const track = useAnalytics()
  const [showReasons, setShowReasons] = useState(false)
  const [showAlternatives, setShowAlternatives] = useState(false)
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const primary = recommendation.primary

  const contextChips: string[] = []
  if (checkIn?.nextActivity && checkIn.nextActivity.kind !== 'rest') {
    contextChips.push(
      t('recommendation.context.activity', {
        name: t(sportNameKey(sportCatalog, checkIn.nextActivity.kind)),
      }),
    )
  }
  if (checkIn?.availableMinutes) {
    contextChips.push(
      t('recommendation.context.minutes', { count: checkIn.availableMinutes }),
    )
  }
  if (checkIn && checkIn.fatigue >= 7) {
    contextChips.push(t('recommendation.context.fatigue'))
  }
  if (checkIn && checkIn.pain > 0) {
    contextChips.push(t('recommendation.context.pain'))
  }

  const exerciseItems = (primary?.items ?? []).filter(
    (item) => item.kind === 'exercise',
  )
  const previewItems = exerciseItems.slice(0, PREVIEW_LIMIT)
  const topReasons = recommendation.reasons.slice(0, 3)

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
              {' · '}
              {t('recommendation.exercises', { count: exerciseItems.length })}
            </Card.Description>
          </Card.Header>
          <Card.Content className="flex flex-col gap-3">
            {contextChips.length > 0 ? (
              <div className="flex flex-col gap-1">
                <p className="text-xs uppercase tracking-wide text-muted">
                  {t('recommendation.context.title')}
                </p>
                <div className="flex flex-wrap gap-1">
                  {contextChips.map((chip) => (
                    <span
                      key={chip}
                      className="rounded-full bg-surface-secondary px-2 py-0.5 text-xs text-muted"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {topReasons.length > 0 ? (
              <ul className="flex flex-col gap-1 text-sm text-muted">
                {topReasons.map((reason) => (
                  <li key={reason.key}>· {t(reason.key, reason.params)}</li>
                ))}
              </ul>
            ) : null}

            {previewItems.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {previewItems.map((item) => {
                  const exercise = exercisesById.get(item.exerciseId)
                  return (
                    <li
                      key={item.exerciseId}
                      className="flex items-start justify-between gap-3 text-sm"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-foreground">
                          {exercise
                            ? localize(exercise.name, locale)
                            : item.exerciseId}
                        </span>
                        {exercise ? (
                          <span className="block truncate text-xs text-muted">
                            {localize(exercise.summary, locale)}
                          </span>
                        ) : null}
                      </span>
                      <span className="shrink-0 text-xs text-muted">
                        {formatPrescription(item.prescription, t)}
                      </span>
                    </li>
                  )
                })}
              </ul>
            ) : null}

            {onStart ? (
              <Button
                variant="primary"
                className="mt-1"
                onPress={() => onStart(primary)}
              >
                {t('recommendation.start')}
              </Button>
            ) : null}

            <div className="flex flex-wrap gap-2">
              {recommendation.reasons.length > 0 ? (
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
              ) : null}
              {recommendation.alternatives.length > 0 ? (
                <Button
                  size="sm"
                  variant="tertiary"
                  onPress={() => setShowAlternatives((current) => !current)}
                >
                  {t('recommendation.moreOptions')} (
                  {recommendation.alternatives.length})
                </Button>
              ) : null}
              {onAdjust ? (
                <Button size="sm" variant="tertiary" onPress={onAdjust}>
                  {t('recommendation.adjust')}
                </Button>
              ) : null}
              {onRecalculate ? (
                <Button size="sm" variant="tertiary" onPress={onRecalculate}>
                  {t('recommendation.recalculate')}
                </Button>
              ) : null}
            </div>

            {showReasons ? (
              <div className="flex flex-col gap-2 border-t border-border pt-2">
                <ul className="list-disc pl-5 text-xs text-muted">
                  {recommendation.reasons.map((reason) => (
                    <li key={reason.key}>{t(reason.key, reason.params)}</li>
                  ))}
                </ul>
                {recommendation.excludedMethods.length > 0 ? (
                  <div>
                    <p className="text-xs font-medium">
                      {t('recommendation.excluded')}
                    </p>
                    <ul className="list-disc pl-5 text-xs text-muted">
                      {recommendation.excludedMethods.map((entry) => (
                        <li key={entry.method}>
                          {t(`enums.methods.${entry.method}`)}:{' '}
                          {t(entry.reasonKey)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}
          </Card.Content>
        </Card>
      ) : (
        <p className="text-sm text-muted">{t('recommendation.empty')}</p>
      )}

      {showAlternatives && recommendation.alternatives.length > 0 ? (
        <ul className="flex flex-col gap-2">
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
      ) : null}
    </div>
  )
}
