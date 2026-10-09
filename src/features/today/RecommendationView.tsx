import { Button, Card } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { SafetyBanner } from '@/components/feedback/SafetyBanner'
import { exercisesById } from '@/content'
import type { Prescription } from '@/domain/exercise/types'
import type {
  GeneratedRoutine,
  Recommendation,
} from '@/domain/recommendation/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'

type RecommendationViewProps = {
  recommendation: Recommendation
  onStart?: (routine: GeneratedRoutine) => void
}

export function RecommendationView({
  recommendation,
  onStart,
}: RecommendationViewProps) {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const primary = recommendation.primary

  function formatPrescription(prescription: Prescription): string {
    const base = `${prescription.sets} × ${prescription.value} ${t(`units.${prescription.unit}`)}`
    return prescription.perSide
      ? `${base} (${t('recommendation.perSide')})`
      : base
  }

  return (
    <div className="flex flex-col gap-3">
      <SafetyBanner
        status={recommendation.status}
        messageKey={recommendation.safetyMessageKey}
      />

      {primary ? (
        <Card>
          <Card.Header>
            <Card.Title>{t(primary.titleKey)}</Card.Title>
            <Card.Description>
              {t('recommendation.minutes', {
                count: primary.estimatedMinutes,
              })}
            </Card.Description>
          </Card.Header>
          <Card.Content>
            <ul className="flex flex-col gap-2 text-sm">
              {primary.items.map((item) => {
                if (item.kind === 'label') {
                  return (
                    <li key={item.label.es}>{localize(item.label, locale)}</li>
                  )
                }
                const exercise = exercisesById.get(item.exerciseId)
                return (
                  <li
                    key={item.exerciseId}
                    className="flex justify-between gap-3"
                  >
                    <span>
                      {exercise
                        ? localize(exercise.name, locale)
                        : item.exerciseId}
                    </span>
                    <span className="shrink-0 text-foreground/60">
                      {formatPrescription(item.prescription)}
                    </span>
                  </li>
                )
              })}
            </ul>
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
        <p className="text-sm text-foreground/60">
          {t('recommendation.empty')}
        </p>
      )}

      {recommendation.alternatives.length > 0 ? (
        <div>
          <p className="text-sm font-medium">
            {t('recommendation.alternatives')}
          </p>
          <ul className="mt-1 flex flex-col gap-1 text-sm text-foreground/70">
            {recommendation.alternatives.map((alternative) => (
              <li key={alternative.id} className="flex justify-between gap-3">
                <span>{t(alternative.titleKey)}</span>
                <span>
                  {t('recommendation.minutes', {
                    count: alternative.estimatedMinutes,
                  })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {recommendation.reasons.length > 0 ? (
        <div>
          <p className="text-sm font-medium">{t('recommendation.reasons')}</p>
          <ul className="mt-1 list-disc pl-5 text-xs text-foreground/60">
            {recommendation.reasons.map((reason) => (
              <li key={reason.key}>{t(reason.key, reason.params)}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {recommendation.excludedMethods.length > 0 ? (
        <div>
          <p className="text-sm font-medium">{t('recommendation.excluded')}</p>
          <ul className="mt-1 list-disc pl-5 text-xs text-foreground/60">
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
