import { Button } from '@heroui/react'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'

const tap = { scale: 0.9 }
const tapSmall = { scale: 0.94 }
const spring = { type: 'spring', stiffness: 500, damping: 30 } as const

type PlayerControlsProps = {
  isPaused: boolean
  canPrevious: boolean
  canSubstitute?: boolean
  onPlay: () => void
  onPause: () => void
  onPrevious: () => void
  onSkip: () => void
  onSubstitute?: () => void
  onFinish: () => void
  onAbandon: () => void
}

function PlayIcon() {
  return (
    <svg
      className="h-8 w-8"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 5.5v13a1 1 0 0 0 1.53.85l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5Z" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg
      className="h-8 w-8"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect x="6" y="5" width="4" height="14" rx="1.6" />
      <rect x="14" y="5" width="4" height="14" rx="1.6" />
    </svg>
  )
}

function PreviousIcon() {
  return (
    <svg
      className="h-6 w-6"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M18 6.2v11.6a1 1 0 0 1-1.52.85l-8-4.8a1 1 0 0 1 0-1.7l8-4.8A1 1 0 0 1 18 6.2Z" />
      <rect x="5" y="5" width="2.6" height="14" rx="1.3" />
    </svg>
  )
}

function SkipIcon() {
  return (
    <svg
      className="h-6 w-6"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M6 6.2v11.6a1 1 0 0 0 1.52.85l8-4.8a1 1 0 0 0 0-1.7l-8-4.8A1 1 0 0 0 6 6.2Z" />
      <rect x="16.4" y="5" width="2.6" height="14" rx="1.3" />
    </svg>
  )
}

function FlagIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 3v18" />
      <path d="M5 4h11l-2 4 2 4H5" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

export function PlayerControls({
  isPaused,
  canPrevious,
  canSubstitute = false,
  onPlay,
  onPause,
  onPrevious,
  onSkip,
  onSubstitute,
  onFinish,
  onAbandon,
}: PlayerControlsProps) {
  const { t } = useTranslation()

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="flex items-center justify-center gap-7">
        <motion.div whileTap={tap} transition={spring}>
          <Button
            isIconOnly
            size="lg"
            variant="secondary"
            className="h-14 w-14 rounded-full"
            aria-label={t('player.previous')}
            isDisabled={!canPrevious}
            onPress={onPrevious}
          >
            <PreviousIcon />
          </Button>
        </motion.div>

        <motion.div whileTap={tap} transition={spring}>
          <Button
            isIconOnly
            variant="primary"
            className="h-20 w-20 rounded-full"
            aria-label={isPaused ? t('player.resume') : t('player.pause')}
            onPress={isPaused ? onPlay : onPause}
          >
            <motion.span
              key={isPaused ? 'play' : 'pause'}
              initial={{ scale: 0.6, opacity: 0, rotate: -20 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="flex"
            >
              {isPaused ? <PlayIcon /> : <PauseIcon />}
            </motion.span>
          </Button>
        </motion.div>

        <motion.div whileTap={tap} transition={spring}>
          <Button
            isIconOnly
            size="lg"
            variant="secondary"
            className="h-14 w-14 rounded-full"
            aria-label={t('player.skip')}
            onPress={onSkip}
          >
            <SkipIcon />
          </Button>
        </motion.div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {canSubstitute && onSubstitute ? (
          <motion.div whileTap={tapSmall} transition={spring}>
            <Button
              size="sm"
              variant="secondary"
              aria-label={t('player.swapExercise')}
              onPress={onSubstitute}
            >
              {t('player.swapExercise')}
            </Button>
          </motion.div>
        ) : null}
        <motion.div whileTap={tapSmall} transition={spring}>
          <Button size="sm" variant="tertiary" onPress={onFinish}>
            <span className="flex items-center gap-2">
              <FlagIcon />
              {t('player.finish')}
            </span>
          </Button>
        </motion.div>
        <motion.div whileTap={tapSmall} transition={spring}>
          <Button size="sm" variant="ghost" onPress={onAbandon}>
            <span className="flex items-center gap-2 text-danger">
              <CloseIcon />
              {t('player.abandon')}
            </span>
          </Button>
        </motion.div>
      </div>
    </div>
  )
}
