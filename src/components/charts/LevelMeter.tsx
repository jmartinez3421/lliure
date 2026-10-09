type LevelTone = 'danger' | 'warning' | 'accent' | 'secondary' | 'success'

const TONE_FILL: Record<LevelTone, string> = {
  danger: 'bg-danger',
  warning: 'bg-warning',
  accent: 'bg-accent',
  secondary: 'bg-brand-secondary',
  success: 'bg-success',
}

type LevelMeterProps = {
  label: string
  /** Nivel 1–5. */
  level: number
  tone: LevelTone
  /** Máximo de la escala (por defecto 5). */
  max?: number
  hint?: string
}

/**
 * Medidor de nivel 1–5 con segmentos. Muestra el valor numérico además del
 * color (nunca solo color) y expone `role="meter"` para lectores de pantalla.
 */
export function LevelMeter({
  label,
  level,
  tone,
  max = 5,
  hint,
}: LevelMeterProps) {
  const clamped = Math.min(max, Math.max(1, Math.round(level)))
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs text-muted">{label}</span>
        <span className="text-sm font-semibold tabular-nums">
          {clamped}
          <span className="text-xs text-muted">/{max}</span>
        </span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={max}
        aria-valuenow={clamped}
        className="flex gap-1"
      >
        {Array.from({ length: max }, (_, index) => (
          <span
            key={index}
            className={[
              'h-2 flex-1 rounded-full transition-colors',
              index < clamped ? TONE_FILL[tone] : 'bg-surface-secondary',
            ].join(' ')}
          />
        ))}
      </div>
      {hint ? <span className="text-[11px] text-muted">{hint}</span> : null}
    </div>
  )
}
