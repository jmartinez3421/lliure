type ProgressTrackProps = {
  label: string
  current: number
  target: number
  /** Clase de relleno; por defecto, el tono activo. */
  fill?: string
  /** Sobre un bloque de color, el carril es el canto y el relleno, papel. */
  onTone?: boolean
}

/** Carril de progreso accesible, acotado entre 0 y el objetivo (mínimo 1). */
export function ProgressTrack({
  label,
  current,
  target,
  fill = 'bg-tone',
  onTone = false,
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
      className={`h-4 overflow-hidden rounded-full ${onTone ? 'bg-tone-edge' : 'bg-surface-tertiary'}`}
    >
      <div
        className={`relative h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none ${onTone ? 'bg-tone-paper' : fill}`}
        style={{ width: `${(now / max) * 100}%` }}
      >
        {/* Brillo: da volumen sin degradados. */}
        {now > 0 ? (
          <span className="absolute inset-x-2 top-1 h-1 rounded-full bg-tone-paper/35" />
        ) : null}
      </div>
    </div>
  )
}
