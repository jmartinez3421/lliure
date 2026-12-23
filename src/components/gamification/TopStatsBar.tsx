import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  BoltIcon,
  CrystalIcon,
  FlameIcon,
  ShieldIcon,
} from '@/components/ui/icons'

type TopStatsBarProps = {
  streakDays: number
  shields: number
  crystals: number
  level: number
}

function Stat({
  icon,
  value,
  label,
}: {
  icon: ReactNode
  value: number
  label: string
}) {
  return (
    <li className="flex h-8 items-center gap-1 rounded-full bg-surface px-2.5 text-[13px] font-semibold tabular-nums">
      {icon}
      <span aria-hidden>{value}</span>
      <span className="sr-only">{label}</span>
    </li>
  )
}

/** Racha, escudos, cristales y nivel en píldoras compactas. */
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
      className="flex flex-wrap items-center gap-1.5"
    >
      <Stat
        icon={<FlameIcon className="h-4 w-4 text-streak-ember" />}
        value={streakDays}
        label={t('gamification.streak', { count: streakDays })}
      />
      <Stat
        icon={<ShieldIcon className="h-4 w-4 text-frost-crystal" />}
        value={shields}
        label={t('gamification.shields', { value: shields })}
      />
      <Stat
        icon={<CrystalIcon className="h-4 w-4 text-frost-crystal" />}
        value={crystals}
        label={t('gamification.crystals', { value: crystals })}
      />
      <Stat
        icon={<BoltIcon className="h-4 w-4 text-xp-amber" />}
        value={level}
        label={t('gamification.level', { level })}
      />
    </ul>
  )
}
