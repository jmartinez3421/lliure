import { useTranslation } from 'react-i18next'
import { CrystalIcon } from '@/components/ui/icons'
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
    <div className="flex items-center gap-3 rounded-2xl bg-surface p-3.5">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="font-medium">{title}</span>
          <span className="text-xs tabular-nums text-muted">
            {Math.min(current, target)}/{target}
          </span>
        </div>
        <ProgressTrack
          label={title}
          current={current}
          target={target}
          fill="bg-frost-crystal"
        />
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
        <span className="text-xs font-medium text-muted">
          {t('gamification.claimed')}
        </span>
      ) : (
        <span className="flex items-center gap-1 text-xs font-medium text-frost-crystal">
          <CrystalIcon className="h-4 w-4" />
          <span>{rewardLabel}</span>
        </span>
      )}
    </div>
  )
}
