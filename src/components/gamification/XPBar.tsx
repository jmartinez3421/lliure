import { useTranslation } from 'react-i18next'
import { ProgressTrack } from './ProgressTrack'

type XPBarProps = {
  level: number
  /** XP acumulada dentro del nivel. */
  current: number
  /** XP que pide el nivel. */
  target: number
  /** Dentro de un bloque de color. */
  onTone?: boolean
  /** Sobre papel: texto del tono en vez del gris del tema. */
  onPaper?: boolean
}

export function XPBar({ level, current, target, onTone, onPaper }: XPBarProps) {
  const { t } = useTranslation()
  const label = t('gamification.level', { level })
  return (
    <div className={`flex flex-col gap-1.5 ${onTone ? '' : 'tone-amber'}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-display text-lg">{label}</span>
        <span
          className={`text-sm font-medium tabular-nums ${onTone || onPaper ? '' : 'text-muted'}`}
        >
          {t('gamification.xp', { current, target })}
        </span>
      </div>
      <ProgressTrack
        label={label}
        current={current}
        target={target}
        onTone={onTone}
      />
    </div>
  )
}
