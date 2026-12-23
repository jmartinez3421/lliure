import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TactileButton } from '@/components/gamification/TactileButton'
import { ExerciseInstructionsDialog } from '@/components/ui/ExerciseInstructionsDialog'
import { CaretDownIcon, PlayIcon } from '@/components/ui/icons'
import type { Tone } from '@/components/ui/tones'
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
import { SessionCard } from './SessionCard'

type RecommendationViewProps = {
  recommendation: Recommendation
  /** Color de la tarjeta; Senda lo baja con molestias. */
  tone?: Tone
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
  tone = 'ember',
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
    'flex min-h-11 items-center text-sm font-semibold underline underline-offset-4'

  return (
    <>
      <SessionCard
        tone={tone}
        kicker={t('recommendation.primary')}
        title={title}
        meta={[
          t('recommendation.minutes', { count: primary.estimatedMinutes }),
          t('recommendation.exercises', { count: exerciseItems.length }),
          t('floki.xp', { value: estimatedXp(primary.estimatedMinutes) }),
        ].join(' · ')}
      >
        {contextChips.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {contextChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex h-7 items-center rounded-lg bg-tone-edge px-2.5 text-xs font-semibold text-tone-paper"
              >
                {chip.label}
              </span>
            ))}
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
            <PlayIcon />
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
              className="flex min-h-12 w-full items-center gap-2.5 rounded-2xl bg-tone-edge px-4 text-[15px] font-semibold text-tone-paper"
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
                  'ml-auto h-3.5 w-3.5 transition-transform',
                  showExercises ? 'rotate-180' : '',
                ].join(' ')}
              />
            </button>
            {showExercises ? (
              <div
                id="today-session-exercises"
                className="mt-2 rounded-2xl bg-surface px-3 text-foreground"
              >
                <ExerciseList
                  items={exerciseItems}
                  onOpenExercise={setOpenExerciseId}
                />
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-center gap-x-4">
          {onAdjust ? (
            <button
              type="button"
              onClick={() => {
                setShowExercises(false)
                onAdjust()
              }}
              className={textAction}
            >
              {t('recommendation.adjust')}
            </button>
          ) : null}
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
      </SessionCard>

      <ExerciseInstructionsDialog
        exerciseId={openExerciseId}
        onClose={() => setOpenExerciseId(null)}
      />
    </>
  )
}
