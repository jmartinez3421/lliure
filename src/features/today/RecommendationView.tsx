import { Button, Card } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SafetyBanner } from '@/components/feedback/SafetyBanner'
import { ExerciseInstructionsDialog } from '@/components/ui/ExerciseInstructionsDialog'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { exercisesById } from '@/content'
import {
  hasChanges,
  type RecommendationChange,
} from '@/domain/recommendation/diff'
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
  /** Cambios respecto al cálculo anterior (se muestran bajo demanda). */
  changes?: RecommendationChange
  /** Variante del CTA de inicio; permite una sola acción primaria en Hoy. */
  startVariant?: 'primary' | 'secondary'
}

export function RecommendationView({
  recommendation,
  onStart,
  checkIn,
  onAdjust,
  onRecalculate,
  changes,
  startVariant = 'primary',
}: RecommendationViewProps) {
  const { t, i18n } = useTranslation()
  const track = useAnalytics()
  const [showReasons, setShowReasons] = useState(false)
  const [showAlternatives, setShowAlternatives] = useState(false)
  const [showChanges, setShowChanges] = useState(false)
  const [showAllExercises, setShowAllExercises] = useState(false)
  const [openExerciseId, setOpenExerciseId] = useState<string | null>(null)
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const primary = recommendation.primary

  function exerciseName(id: string): string {
    const exercise = exercisesById.get(id)
    return exercise ? localize(exercise.name, locale) : id
  }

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
  const visibleItems = showAllExercises ? exerciseItems : previewItems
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
            <SectionTitle>
              {primary.title
                ? localize(primary.title, locale)
                : t(primary.titleKey)}
            </SectionTitle>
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

            {visibleItems.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {visibleItems.map((item) => {
                  const exercise = exercisesById.get(item.exerciseId)
                  const name = exercise
                    ? localize(exercise.name, locale)
                    : item.exerciseId
                  return (
                    <li
                      key={item.exerciseId}
                      className="flex items-start justify-between gap-3 text-sm"
                    >
                      <span className="min-w-0">
                        {exercise ? (
                          <button
                            type="button"
                            onClick={() => setOpenExerciseId(item.exerciseId)}
                            aria-label={t('exercises.dialog.open', { name })}
                            className="block max-w-full truncate rounded-sm text-left text-foreground decoration-dotted underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
                          >
                            {name}
                          </button>
                        ) : (
                          <span className="block truncate text-foreground">
                            {name}
                          </span>
                        )}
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

            {exerciseItems.length > PREVIEW_LIMIT ? (
              <Button
                size="sm"
                variant="tertiary"
                className="self-start"
                onPress={() => setShowAllExercises((current) => !current)}
              >
                {showAllExercises
                  ? t('recommendation.showLess')
                  : t('recommendation.showAll', {
                      count: exerciseItems.length,
                    })}
              </Button>
            ) : null}

            {onStart ? (
              <Button
                variant={startVariant}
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
              {changes && hasChanges(changes) ? (
                <Button
                  size="sm"
                  variant="tertiary"
                  onPress={() => setShowChanges((current) => !current)}
                >
                  {showChanges
                    ? t('recommendation.changes.hide')
                    : t('recommendation.changes.show')}
                </Button>
              ) : null}
            </div>

            {showChanges && changes ? (
              <div className="flex flex-col gap-1 rounded-md bg-surface-secondary p-2 text-xs text-muted">
                <p className="font-medium text-foreground">
                  {t('recommendation.changes.title')}
                </p>
                {changes.status ? (
                  <p>
                    {t('recommendation.changes.status', {
                      from: t(`recommendation.status.${changes.status.from}`),
                      to: t(`recommendation.status.${changes.status.to}`),
                    })}
                  </p>
                ) : null}
                {changes.minutes ? (
                  <p>
                    {t('recommendation.changes.minutes', {
                      from: changes.minutes.from,
                      to: changes.minutes.to,
                    })}
                  </p>
                ) : null}
                {changes.added.length > 0 ? (
                  <p>
                    {t('recommendation.changes.added')}:{' '}
                    {changes.added.map(exerciseName).join(', ')}
                  </p>
                ) : null}
                {changes.removed.length > 0 ? (
                  <p>
                    {t('recommendation.changes.removed')}:{' '}
                    {changes.removed.map(exerciseName).join(', ')}
                  </p>
                ) : null}
                {changes.excluded.length > 0 ? (
                  <p>
                    {t('recommendation.changes.excluded')}:{' '}
                    {changes.excluded
                      .map((method) => t(`enums.methods.${method}`))
                      .join(', ')}
                  </p>
                ) : null}
              </div>
            ) : null}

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
                  {alternative.title
                    ? localize(alternative.title, locale)
                    : t(alternative.titleKey)}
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

      <ExerciseInstructionsDialog
        exerciseId={openExerciseId}
        onClose={() => setOpenExerciseId(null)}
      />
    </div>
  )
}
