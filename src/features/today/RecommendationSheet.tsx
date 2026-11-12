import { Button, Modal, useOverlayState } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ExerciseInstructionsDialog } from '@/components/ui/ExerciseInstructionsDialog'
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
import { formatPrescription } from '@/lib/prescription'

type RecommendationSheetProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  mode: 'why' | 'alternatives'
  recommendation: Recommendation
  onStart?: (routine: GeneratedRoutine) => void
  checkIn?: DailyCheckIn
  changes?: RecommendationChange
  /** Incluye la rutina recomendada como primera opción (programa activo). */
  includePrimary?: boolean
}

/**
 * Hoja inferior con el detalle de la recomendación: motivos, ejercicios,
 * exclusiones y cambios («por qué») o alternativas. Vive fuera de la tarjeta
 * para que Hoy tenga una sola acción a la vista.
 */
export function RecommendationSheet({
  isOpen,
  onOpenChange,
  mode,
  recommendation,
  onStart,
  checkIn,
  changes,
  includePrimary = false,
}: RecommendationSheetProps) {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const [openExerciseId, setOpenExerciseId] = useState<string | null>(null)
  const state = useOverlayState({ isOpen, onOpenChange })
  const primary = recommendation.primary

  function exerciseName(id: string): string {
    const exercise = exercisesById.get(id)
    return exercise ? localize(exercise.name, locale) : id
  }

  const exerciseItems = (primary?.items ?? []).filter(
    (item) => item.kind === 'exercise',
  )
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

  return (
    <>
      <Modal state={state}>
        <Modal.Backdrop>
          <Modal.Container placement="bottom" scroll="inside">
            <Modal.Dialog>
              <Modal.Header>
                <Modal.Heading>
                  {mode === 'why'
                    ? t('recommendation.why')
                    : t('recommendation.alternatives')}
                </Modal.Heading>
                <Modal.CloseTrigger aria-label={t('exercises.dialog.close')} />
              </Modal.Header>
              <Modal.Body className="flex flex-col gap-4">
                {mode === 'why' ? (
                  <>
                    {recommendation.reasons.length > 0 ? (
                      <ul className="flex flex-col gap-2 text-sm">
                        {recommendation.reasons.map((reason) => (
                          <li key={reason.key} className="flex gap-2">
                            <span aria-hidden className="text-muted">
                              ·
                            </span>
                            <span>{t(reason.key, reason.params)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {contextChips.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {contextChips.map((chip) => (
                          <span
                            key={chip}
                            className="rounded-full bg-surface-secondary px-2.5 py-1 text-[11.5px] text-muted"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    {exerciseItems.length > 0 ? (
                      <ul className="flex flex-col divide-y divide-border">
                        {exerciseItems.map((item) => {
                          const exercise = exercisesById.get(item.exerciseId)
                          const name = exercise
                            ? localize(exercise.name, locale)
                            : item.exerciseId
                          return (
                            <li
                              key={item.exerciseId}
                              className="flex items-start justify-between gap-3 py-2.5 text-sm"
                            >
                              <span className="min-w-0">
                                {exercise ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setOpenExerciseId(item.exerciseId)
                                    }
                                    aria-label={t('exercises.dialog.open', {
                                      name,
                                    })}
                                    className="block max-w-full truncate text-left underline decoration-border decoration-dotted underline-offset-2"
                                  >
                                    {name}
                                  </button>
                                ) : (
                                  <span className="block truncate">{name}</span>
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

                    {recommendation.excludedMethods.length > 0 ? (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                          {t('recommendation.excluded')}
                        </p>
                        <ul className="mt-1.5 flex flex-col gap-1 text-xs text-muted">
                          {recommendation.excludedMethods.map((entry) => (
                            <li key={entry.method}>
                              {t(`enums.methods.${entry.method}`)}:{' '}
                              {t(entry.reasonKey)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {changes && hasChanges(changes) ? (
                      <div className="rounded-lg bg-surface-secondary p-3 text-xs text-muted">
                        <p className="font-medium text-foreground">
                          {t('recommendation.changes.title')}
                        </p>
                        {changes.status ? (
                          <p className="mt-1">
                            {t('recommendation.changes.status', {
                              from: t(
                                `recommendation.status.${changes.status.from}`,
                              ),
                              to: t(
                                `recommendation.status.${changes.status.to}`,
                              ),
                            })}
                          </p>
                        ) : null}
                        {changes.minutes ? (
                          <p className="mt-1">
                            {t('recommendation.changes.minutes', {
                              from: changes.minutes.from,
                              to: changes.minutes.to,
                            })}
                          </p>
                        ) : null}
                        {changes.added.length > 0 ? (
                          <p className="mt-1">
                            {t('recommendation.changes.added')}:{' '}
                            {changes.added.map(exerciseName).join(', ')}
                          </p>
                        ) : null}
                        {changes.removed.length > 0 ? (
                          <p className="mt-1">
                            {t('recommendation.changes.removed')}:{' '}
                            {changes.removed.map(exerciseName).join(', ')}
                          </p>
                        ) : null}
                        {changes.excluded.length > 0 ? (
                          <p className="mt-1">
                            {t('recommendation.changes.excluded')}:{' '}
                            {changes.excluded
                              .map((method) => t(`enums.methods.${method}`))
                              .join(', ')}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </>
                ) : (
                  <ul className="flex flex-col divide-y divide-border">
                    {[
                      ...(includePrimary && primary ? [primary] : []),
                      ...recommendation.alternatives,
                    ].map((alternative) => (
                      <li
                        key={alternative.id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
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
                            onPress={() => {
                              onOpenChange(false)
                              onStart(alternative)
                            }}
                          >
                            {t('recommendation.start')}
                          </Button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      <ExerciseInstructionsDialog
        exerciseId={openExerciseId}
        onClose={() => setOpenExerciseId(null)}
      />
    </>
  )
}
