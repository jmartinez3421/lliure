import { useTranslation } from 'react-i18next'
import { CheckIcon, CrystalIcon } from '@/components/ui/icons'
import { ProgressTrack } from './ProgressTrack'
import { TactileButton } from './TactileButton'

type QuestRowProps = {
  title: string
  current: number
  target: number
  /** Cristales de Escarcha que otorga. */
  reward: number
  status: 'active' | 'claimable' | 'claimed'
  onClaim?: () => void
}

/** Misión del día: avance, premio y recogida. */
export function QuestRow({
  title,
  current,
  target,
  reward,
  status,
  onClaim,
}: QuestRowProps) {
  const { t } = useTranslation()
  const rewardLabel = t('gamification.reward', { count: reward })
  return (
    <div className="tone-glacier flex items-center gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2 text-[15px]">
          <span className="font-semibold">{title}</span>
          <span className="text-sm font-medium tabular-nums text-muted">
            {Math.min(current, target)}/{target}
          </span>
        </div>
        <ProgressTrack label={title} current={current} target={target} />
      </div>
      {status === 'claimable' ? (
        <TactileButton
          sound="crystal"
          size="sm"
          aria-label={t('gamification.claim', { reward: rewardLabel, title })}
          onPress={onClaim}
        >
          <CrystalIcon className="h-4 w-4" />
          {reward}
        </TactileButton>
      ) : status === 'claimed' ? (
        <span className="tone-mint flex w-16 flex-col items-center gap-0.5 text-xs font-semibold text-tone-text">
          <CheckIcon className="size-6" />
          {t('gamification.claimed')}
        </span>
      ) : (
        <span className="flex w-18 flex-col items-center text-center text-xs font-semibold text-tone-text">
          <CrystalIcon className="tone-icon size-7" />
          <span>{rewardLabel}</span>
        </span>
      )}
    </div>
  )
}
