import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TactileButton } from '@/components/gamification/TactileButton'
import { PlayIcon } from '@/components/ui/icons'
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
import { SessionCard } from './SessionCard'
import { SessionExercises } from './SessionExercises'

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
  // Cambiar la clave pliega la lista al empezar o al abrir una hoja.
  const [round, setRound] = useState(0)
  const fold = () => setRound((current) => current + 1)
  const primary = recommendation.primary

  if (!primary) {
    return <p className="text-sm text-muted">{t('recommendation.empty')}</p>
  }

  const exerciseItems = primary.items.filter((item) => item.kind === 'exercise')

  const hasActivity =
    checkIn?.nextActivity !== undefined && checkIn.nextActivity.kind !== 'rest'

  const title = primary.title
    ? localize(primary.title, locale)
    : t(hasActivity ? 'plan.routine.preSport' : primary.titleKey)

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
      {recommendation.dose ? (
        <p className="text-[15px]">
          {t(
            recommendation.dose.minutes >= recommendation.dose.goalMinutes
              ? 'recommendation.doseDone'
              : 'recommendation.dose',
            {
              minutes: recommendation.dose.minutes,
              goal: recommendation.dose.goalMinutes,
            },
          )}
        </p>
      ) : null}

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
            fold()
            onStart(primary)
          }}
        >
          <PlayIcon />
          {t('recommendation.start')}
        </TactileButton>
      ) : null}

      <SessionExercises key={round} items={exerciseItems} />

      <div className="flex flex-wrap items-center justify-center gap-x-4">
        {onAdjust ? (
          <button
            type="button"
            onClick={() => {
              fold()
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
              fold()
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
              fold()
              onOpenAlternatives()
            }}
            className={textAction}
          >
            {t('today.session.other')}
          </button>
        ) : null}
      </div>
    </SessionCard>
  )
}
