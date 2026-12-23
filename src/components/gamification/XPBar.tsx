import { useTranslation } from 'react-i18next'
import { ProgressTrack } from './ProgressTrack'

type XPBarProps = {
  level: number
  /** XP acumulada dentro del nivel. */
  current: number
  /** XP que pide el nivel. */
  target: number
}

export function XPBar({ level, current, target }: XPBarProps) {
  const { t } = useTranslation()
  const label = t('gamification.level', { level })
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold">{label}</span>
        <span className="text-xs tabular-nums text-muted">
          {t('gamification.xp', { current, target })}
        </span>
      </div>
      <ProgressTrack
        label={label}
        current={current}
        target={target}
        fill="bg-xp-amber"
      />
    </div>
  )
}
