import type { BreathingDay } from '@/domain/breathing/metrics'

type DailyBarsProps = {
  days: BreathingDay[]
  ariaLabel: string
}

function shortDate(date: string | undefined): string {
  if (!date) return ''
  const [, month, day] = date.split('-')
  return `${day}/${month}`
}

/**
 * Gráfica de barras diaria en SVG/CSS puro (sin dependencias). El resumen
 * textual va fuera; aquí las barras son decorativas y el conjunto se anuncia con
 * una etiqueta accesible.
 */
export function DailyBars({ days, ariaLabel }: DailyBarsProps) {
  const max = Math.max(1, ...days.map((day) => day.minutes))
  const first = days[0]?.date
  const last = days[days.length - 1]?.date

  return (
    <figure className="flex flex-col gap-2" role="img" aria-label={ariaLabel}>
      <div className="flex h-32 items-end gap-px" aria-hidden="true">
        {days.map((day) => {
          const ratio = day.minutes / max
          return (
            <span
              key={day.date}
              className="relative flex h-full flex-1 items-end rounded-t bg-surface-secondary/60"
            >
              <span
                className="w-full rounded-t bg-gradient-accent"
                style={{
                  height:
                    day.minutes > 0 ? `${Math.max(4, ratio * 100)}%` : '2px',
                }}
              />
            </span>
          )
        })}
      </div>
      <figcaption className="flex justify-between text-[10px] tabular-nums text-muted">
        <span>{shortDate(first)}</span>
        <span>{shortDate(last)}</span>
      </figcaption>
    </figure>
  )
}
