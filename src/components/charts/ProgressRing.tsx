type ProgressRingProps = {
  /** Valor actual. */
  value: number
  /** Objetivo. */
  max: number
  /** Texto central grande (por defecto `value`). */
  centerLabel?: string
  /** Texto pequeño bajo el centro. */
  caption?: string
  tone?: 'accent' | 'secondary'
  size?: number
  ariaLabel: string
}

/**
 * Anillo de progreso SVG. Accesible (`role="img"` con etiqueta) y con el valor
 * también en texto para no depender del color.
 */
export function ProgressRing({
  value,
  max,
  centerLabel,
  caption,
  tone = 'accent',
  size = 96,
  ariaLabel,
}: ProgressRingProps) {
  const safeMax = max > 0 ? max : 1
  const ratio = Math.min(1, Math.max(0, value / safeMax))
  const stroke = 8
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const dash = circumference * ratio
  const toneClass = tone === 'accent' ? 'text-accent' : 'text-brand-secondary'

  return (
    <div
      className="relative inline-flex items-center justify-center"
      role="img"
      aria-label={ariaLabel}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-surface-secondary"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          className={toneClass}
        />
      </svg>
      <div className="absolute flex max-w-[72%] flex-col items-center leading-none">
        <span className="text-xl font-semibold tabular-nums">
          {centerLabel ?? value}
        </span>
        {caption ? (
          <span className="mt-1 break-words text-center text-[9px] uppercase leading-tight tracking-wide text-muted">
            {caption}
          </span>
        ) : null}
      </div>
    </div>
  )
}
