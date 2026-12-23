import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  BoltIcon,
  CrystalIcon,
  FlameIcon,
  ShieldIcon,
} from '@/components/ui/icons'
import { toneClass, type Tone } from '@/components/ui/tones'

type TopStatsBarProps = {
  streakDays: number
  shields: number
  crystals: number
  level: number
}

function Stat({
  tone,
  icon,
  value,
  label,
}: {
  tone: Tone
  icon: ReactNode
  value: number
  label: string
}) {
  return (
    <li
      className={`${toneClass(tone)} flex items-center gap-1 font-display text-lg text-tone-text tabular-nums`}
    >
      {icon}
      <span aria-hidden>{value}</span>
      <span className="sr-only">{label}</span>
    </li>
  )
}

/** Racha, escudos, cristales y nivel, siempre a la vista. */
export function TopStatsBar({
  streakDays,
  shields,
  crystals,
  level,
}: TopStatsBarProps) {
  const { t } = useTranslation()
  return (
    <ul
      aria-label={t('gamification.stats')}
      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1"
    >
      <Stat
        tone="ember"
        icon={<FlameIcon className="tone-icon size-7" />}
        value={streakDays}
        label={t('gamification.streak', { count: streakDays })}
      />
      <Stat
        tone="aurora"
        icon={<ShieldIcon className="tone-icon size-7" />}
        value={shields}
        label={t('gamification.shields', { value: shields })}
      />
      <Stat
        tone="glacier"
        icon={<CrystalIcon className="tone-icon size-7" />}
        value={crystals}
        label={t('gamification.crystals', { value: crystals })}
      />
      <Stat
        tone="amber"
        icon={<BoltIcon className="tone-icon size-7" />}
        value={level}
        label={t('gamification.level', { level })}
      />
    </ul>
  )
}
