import { useTranslation } from 'react-i18next'
import { TactileButton } from '@/components/gamification/TactileButton'
import { PlayIcon } from '@/components/ui/icons'
import type { Tone } from '@/components/ui/tones'
import { estimatedXp } from '@/domain/gamification'
import type { GeneratedRoutine } from '@/domain/recommendation/types'
import { SessionCard } from './SessionCard'
import { SessionExercises } from './SessionExercises'

/** Duraciones que se pueden pedir para los estiramientos. */
const MINUTES = [5, 8, 12] as const

type StretchCardProps = {
  routine: GeneratedRoutine
  tone: Tone
  minutes: number
  onMinutesChange: (minutes: number) => void
  onStart: (routine: GeneratedRoutine) => void
  /** Hoy hay deporte: mejor después. */
  sportName?: string
}

/** Sesión aparte, solo de posturas mantenidas; nunca es la acción primaria. */
export function StretchCard({
  routine,
  tone,
  minutes,
  onMinutesChange,
  onStart,
  sportName,
}: StretchCardProps) {
  const { t } = useTranslation()
  const items = routine.items.filter((item) => item.kind === 'exercise')
  return (
    <SessionCard
      tone={tone}
      kicker={t('today.stretch.kicker')}
      title={t('recommendation.stretch')}
      meta={[
        t('recommendation.minutes', { count: routine.estimatedMinutes }),
        t('recommendation.exercises', { count: items.length }),
        t('floki.xp', { value: estimatedXp(routine.estimatedMinutes) }),
      ].join(' · ')}
    >
      <p className="text-[15px]">
        {sportName
          ? t('today.stretch.afterSport', { sport: sportName })
          : t('today.stretch.hint')}
      </p>
      <div
        role="group"
        aria-label={t('today.stretch.duration')}
        className="flex flex-wrap gap-2"
      >
        {MINUTES.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={minutes === value}
            onClick={() => onMinutesChange(value)}
            className="chip-key"
          >
            {t('recommendation.minutes', { count: value })}
          </button>
        ))}
      </div>
      <TactileButton
        variant="secondary"
        className="w-full"
        onPress={() => onStart(routine)}
      >
        <PlayIcon />
        {t('today.stretch.start')}
      </TactileButton>
      <SessionExercises items={items} showKey="today.stretch.show" />
    </SessionCard>
  )
}
