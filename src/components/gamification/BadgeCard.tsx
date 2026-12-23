import { useTranslation } from 'react-i18next'
import { MedalIcon } from '@/components/ui/icons'

type BadgeCardProps = {
  title: string
  description: string
  unlocked?: boolean
  /** Avance de una insignia pendiente, p. ej. «3/10». */
  progress?: string
}

/** Insignia de la vitrina; el estado se lee, no depende del color. */
export function BadgeCard({
  title,
  description,
  unlocked = false,
  progress,
}: BadgeCardProps) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl bg-surface p-3.5 text-center">
      <span
        className={[
          'flex h-12 w-12 items-center justify-center rounded-full bg-surface-secondary',
          unlocked ? 'text-xp-amber' : 'text-muted',
        ].join(' ')}
      >
        <MedalIcon className="h-6 w-6" />
      </span>
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-xs text-muted">{description}</p>
      <p
        className={`text-[11px] font-medium ${unlocked ? 'text-xp-amber' : 'text-muted'}`}
      >
        {unlocked ? t('gamification.unlocked') : t('gamification.locked')}
        {!unlocked && progress ? ` · ${progress}` : null}
      </p>
    </div>
  )
}
