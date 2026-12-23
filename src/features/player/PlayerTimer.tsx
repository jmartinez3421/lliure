import { motion } from 'framer-motion'

type PlayerTimerProps = {
  remainingMs: number
  durationMs: number
  /** Lado en píxeles. */
  size?: number
  /** Sobre un bloque de color: el anillo toma el color del texto. */
  onTone?: boolean
}

const RADIUS = 54
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function PlayerTimer({
  remainingMs,
  durationMs,
  size = 140,
  onTone = false,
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
        className={`-rotate-90 ${onTone ? '' : 'text-accent'}`}
      >
        <circle
          cx="70"
          cy="70"
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="13"
        />
        <motion.circle
          cx="70"
          cy="70"
          r={RADIUS}
          fill="none"
          stroke={urgent && !onTone ? 'var(--warning)' : 'currentColor'}
          strokeWidth="13"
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
        className={`absolute font-display tabular-nums ${size > 120 ? 'text-6xl' : 'text-4xl'}`}
      >
        {seconds}
      </motion.span>
    </div>
  )
}
