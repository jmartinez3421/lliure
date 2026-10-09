import { Button } from '@heroui/react'
import { useTranslation } from 'react-i18next'

type PlayerControlsProps = {
  isPaused: boolean
  canSubstitute: boolean
  onPlay: () => void
  onPause: () => void
  onSkip: () => void
  onSubstitute: () => void
  onFinish: () => void
  onAbandon: () => void
}

export function PlayerControls({
  isPaused,
  canSubstitute,
  onPlay,
  onPause,
  onSkip,
  onSubstitute,
  onFinish,
  onAbandon,
}: PlayerControlsProps) {
  const { t } = useTranslation()

  return (
    <div className="grid grid-cols-2 gap-3">
      <Button size="lg" variant="primary" onPress={isPaused ? onPlay : onPause}>
        {isPaused ? t('player.resume') : t('player.pause')}
      </Button>
      <Button size="lg" variant="secondary" onPress={onSkip}>
        {t('player.skip')}
      </Button>
      <Button
        size="lg"
        variant="secondary"
        isDisabled={!canSubstitute}
        onPress={onSubstitute}
      >
        {t('player.substitute')}
      </Button>
      <Button size="lg" variant="secondary" onPress={onFinish}>
        {t('player.finish')}
      </Button>
      <Button
        size="lg"
        variant="danger"
        className="col-span-2"
        onPress={onAbandon}
      >
        {t('player.abandon')}
      </Button>
    </div>
  )
}
