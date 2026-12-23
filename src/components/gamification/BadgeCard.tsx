import { useTranslation } from 'react-i18next'
import { LockIcon, MedalIcon } from '@/components/ui/icons'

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
    <div
      className={[
        'tone-amber flex flex-col items-center gap-1 p-3.5 text-center',
        unlocked ? 'block-tone' : 'panel',
      ].join(' ')}
    >
      <span
        className={[
          'mb-1 flex size-16 items-center justify-center rounded-full',
          unlocked
            ? 'bg-tone-paper text-tone-edge'
            : 'bg-surface-secondary text-muted',
        ].join(' ')}
      >
        {unlocked ? (
          <MedalIcon className="size-10" />
        ) : (
          <LockIcon className="size-7" />
        )}
      </span>
      <p className="font-display text-base leading-tight">{title}</p>
      <p className={`text-[13px] leading-snug ${unlocked ? '' : 'text-muted'}`}>
        {description}
      </p>
      <p
        className={`mt-auto pt-1 text-xs font-semibold ${unlocked ? '' : 'text-muted'}`}
      >
        {unlocked ? t('gamification.unlocked') : t('gamification.locked')}
        {!unlocked && progress ? ` · ${progress}` : null}
      </p>
    </div>
  )
}
