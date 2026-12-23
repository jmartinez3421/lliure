type ProgressTrackProps = {
  label: string
  current: number
  target: number
  /** Clase de relleno, p. ej. `bg-xp-amber`. */
  fill: string
}

/** Carril de progreso accesible, acotado entre 0 y el objetivo (mínimo 1). */
export function ProgressTrack({
  label,
  current,
  target,
  fill,
}: ProgressTrackProps) {
  const max = Math.max(1, target)
  const now = Math.min(max, Math.max(0, current))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={now}
      className="h-2 overflow-hidden rounded-full bg-surface-tertiary"
    >
      <div
        className={`h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none ${fill}`}
        style={{ width: `${(now / max) * 100}%` }}
      />
    </div>
  )
}
