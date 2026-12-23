import { motion } from 'framer-motion'

type PlayerTimerProps = {
  remainingMs: number
  durationMs: number
  /** Lado en píxeles. */
  size?: number
}

const RADIUS = 54
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function PlayerTimer({
  remainingMs,
  durationMs,
  size = 140,
}: PlayerTimerProps) {
  const total = Math.max(durationMs, 1)
  const ratio = Math.max(0, Math.min(1, remainingMs / total))
  const offset = CIRCUMFERENCE * (1 - ratio)
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000))
  const urgent = durationMs > 0 && remainingMs <= 3000

  return (
    <div
      className={[
        'relative flex shrink-0 items-center justify-center',
        urgent ? 'animate-timer-pulse' : '',
      ].join(' ')}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 140 140"
        aria-hidden="true"
        className="-rotate-90"
      >
        <defs>
          <linearGradient id="timer-ring" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent)" />
            <stop offset="100%" stopColor="var(--brand-secondary)" />
          </linearGradient>
        </defs>
        <circle
          cx="70"
          cy="70"
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.15"
          strokeWidth="8"
        />
        <motion.circle
          cx="70"
          cy="70"
          r={RADIUS}
          fill="none"
          stroke={urgent ? 'var(--warning)' : 'url(#timer-ring)'}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          initial={false}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.2, ease: 'linear' }}
        />
      </svg>
      <motion.span
        key={seconds}
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="absolute text-3xl font-semibold tabular-nums"
      >
        {seconds}
      </motion.span>
    </div>
  )
}
