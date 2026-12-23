import { Card } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TactileButton } from '@/components/gamification/TactileButton'
import { ExerciseInstructionsDialog } from '@/components/ui/ExerciseInstructionsDialog'
import { CaretDownIcon } from '@/components/ui/icons'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { Tag } from '@/components/ui/Tag'
import { estimatedXp } from '@/domain/gamification'
import type {
  GeneratedRoutine,
  Recommendation,
} from '@/domain/recommendation/types'
import type { DailyCheckIn } from '@/domain/session/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { sportCatalog, sportNameKey } from '@/domain/sports'
import { ExerciseList } from './ExerciseList'

type RecommendationViewProps = {
  recommendation: Recommendation
  onStart?: (routine: GeneratedRoutine) => void
  checkIn?: DailyCheckIn
  /** Abre la hoja con motivos, cambios y exclusiones. */
  onOpenWhy?: () => void
  /** Abre la hoja con las alternativas. */
  onOpenAlternatives?: () => void
  /** Abre el ajuste rápido (duración / foco). */
  onAdjust?: () => void
  /** Variante del CTA de inicio; permite una sola acción primaria en Hoy. */
  startVariant?: 'primary' | 'secondary'
}

/**
 * Tarjeta de la sesión de hoy: título, contexto, una única acción primaria y la
 * lista de ejercicios plegada. El resto del detalle (motivos, alternativas)
 * vive en `RecommendationSheet`.
 */
export function RecommendationView({
  recommendation,
  onStart,
  checkIn,
  onOpenWhy,
  onOpenAlternatives,
  onAdjust,
  startVariant = 'primary',
}: RecommendationViewProps) {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const [showExercises, setShowExercises] = useState(false)
  const [openExerciseId, setOpenExerciseId] = useState<string | null>(null)
  const primary = recommendation.primary

  if (!primary) {
    return <p className="text-sm text-muted">{t('recommendation.empty')}</p>
  }

  const exerciseItems = primary.items.filter((item) => item.kind === 'exercise')

  const hasActivity =
    checkIn?.nextActivity !== undefined && checkIn.nextActivity.kind !== 'rest'

  const title = primary.title
    ? localize(primary.title, locale)
    : t(hasActivity ? 'plan.routine.preSport' : 'plan.routine.recovery')

  const contextChips: { key: string; label: string }[] = []
  if (hasActivity && checkIn?.nextActivity) {
    contextChips.push({
      key: 'activity',
      label: t(sportNameKey(sportCatalog, checkIn.nextActivity.kind)),
    })
  }

  const textAction =
    'text-sm font-medium text-muted underline-offset-4 hover:underline'

  return (
    <>
      <Card>
        <Card.Header>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
            {t('recommendation.primary')}
          </p>
          <SectionTitle>{title}</SectionTitle>
          <Card.Description>
            {t('recommendation.minutes', { count: primary.estimatedMinutes })}
            {' · '}
            {t('recommendation.exercises', { count: exerciseItems.length })}
            {' · '}
            {t('floki.xp', { value: estimatedXp(primary.estimatedMinutes) })}
          </Card.Description>
        </Card.Header>
        <Card.Content className="flex flex-col gap-4">
          {contextChips.length > 0 || onAdjust ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {contextChips.map((chip) => (
                <Tag key={chip.key}>{chip.label}</Tag>
              ))}
              {onAdjust ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowExercises(false)
                    onAdjust()
                  }}
                  className="inline-flex h-6 items-center rounded-full bg-surface-secondary px-2.5 text-[11.5px] font-medium text-muted"
                >
                  {t('recommendation.adjust')}
                </button>
              ) : null}
            </div>
          ) : null}

          {onStart ? (
            <TactileButton
              variant={startVariant}
              className="w-full"
              onPress={() => {
                setShowExercises(false)
                onStart(primary)
              }}
            >
              {t('recommendation.start')}
            </TactileButton>
          ) : null}

          {exerciseItems.length > 0 ? (
            <div className="flex flex-col">
              <button
                type="button"
                aria-expanded={showExercises}
                aria-controls="today-session-exercises"
                onClick={() => setShowExercises((current) => !current)}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-border bg-surface-secondary px-3 text-sm font-medium"
              >
                <span>
                  {showExercises
                    ? t('today.exercises.hide')
                    : t('today.exercises.show', {
                        count: exerciseItems.length,
                      })}
                </span>
                <CaretDownIcon
                  className={[
                    'ml-auto h-3.5 w-3.5 text-muted transition-transform',
                    showExercises ? 'rotate-180' : '',
                  ].join(' ')}
                />
              </button>
              {showExercises ? (
                <div id="today-session-exercises" className="mt-1">
                  <ExerciseList
                    items={exerciseItems}
                    onOpenExercise={setOpenExerciseId}
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            {onOpenWhy && recommendation.reasons.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setShowExercises(false)
                  onOpenWhy()
                }}
                className={textAction}
              >
                {t('today.session.why')}
              </button>
            ) : null}
            {onOpenAlternatives && recommendation.alternatives.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setShowExercises(false)
                  onOpenAlternatives()
                }}
                className={textAction}
              >
                {t('today.session.other')}
              </button>
            ) : null}
          </div>
        </Card.Content>
      </Card>

      <ExerciseInstructionsDialog
        exerciseId={openExerciseId}
        onClose={() => setOpenExerciseId(null)}
      />
    </>
  )
}
