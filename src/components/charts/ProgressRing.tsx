type ProgressRingProps = {
  /** Valor actual. */
  value: number
  /** Objetivo. */
  max: number
  /** Texto central grande (por defecto `value`). */
  centerLabel?: string
  /** Texto pequeño bajo el centro. */
  caption?: string
  size?: number
  ariaLabel: string
}

/**
 * Anillo de progreso SVG para un bloque de color. Accesible (`role="img"` con etiqueta) y con el valor
 * también en texto para no depender del color.
 */
export function ProgressRing({
  value,
  max,
  centerLabel,
  caption,
  size = 96,
  ariaLabel,
}: ProgressRingProps) {
  const safeMax = max > 0 ? max : 1
  const ratio = Math.min(1, Math.max(0, value / safeMax))
  const stroke = 16
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const dash = circumference * ratio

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
          className="text-tone-edge"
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
          className="text-tone-paper"
        />
      </svg>
      <div className="absolute flex max-w-[72%] flex-col items-center leading-none">
        <span className="font-display text-3xl tabular-nums">
          {centerLabel ?? value}
        </span>
        {caption ? (
          <span className="mt-1 break-words text-center text-xs leading-tight font-medium">
            {caption}
          </span>
        ) : null}
      </div>
    </div>
  )
}
