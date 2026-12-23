import { Button } from '@heroui/react'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'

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

type PlayPauseButtonProps = {
  isPaused: boolean
  onPlay: () => void
  onPause: () => void
}

/** Botón grande de pausa y reanudación, común a todos los reproductores. */
export function PlayPauseButton({
  isPaused,
  onPlay,
  onPause,
}: PlayPauseButtonProps) {
  const { t } = useTranslation()
  return (
    <motion.div
      whileTap={{ scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
    >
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
  )
}
