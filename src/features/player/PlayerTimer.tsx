type PlayerTimerProps = {
  remainingMs: number
  durationMs: number
}

const RADIUS = 54
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function PlayerTimer({ remainingMs, durationMs }: PlayerTimerProps) {
  const total = Math.max(durationMs, 1)
  const ratio = Math.max(0, Math.min(1, remainingMs / total))
  const offset = CIRCUMFERENCE * (1 - ratio)
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000))

  return (
    <div className="relative flex items-center justify-center">
      <svg
        width="140"
        height="140"
        viewBox="0 0 140 140"
        aria-hidden="true"
        className="-rotate-90"
      >
        <circle
          cx="70"
          cy="70"
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.15"
          strokeWidth="8"
        />
        <circle
          cx="70"
          cy="70"
          r={RADIUS}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute text-3xl font-semibold tabular-nums">
        {seconds}
      </span>
    </div>
  )
}
