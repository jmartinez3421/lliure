type SparkSeries = {
  values: number[]
  tone: string
  label: string
}

type SparklineProps = {
  series: SparkSeries[]
  /** Valor máximo del eje Y (por defecto 10). */
  max?: number
  height?: number
  /** Etiqueta accesible que resume la tendencia. */
  ariaLabel: string
}

function pointsFor(
  values: number[],
  max: number,
  width: number,
  height: number,
) {
  const step = values.length > 1 ? width / (values.length - 1) : 0
  return values
    .map((value, index) => {
      const x = index * step
      const y = height - (Math.min(max, Math.max(0, value)) / max) * height
      return `${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')
}

/**
 * Gráfica de líneas compacta en SVG puro (sin dependencias). Pensada para
 * tendencias de check-in; el resumen textual va fuera, en la UI.
 */
export function Sparkline({
  series,
  max = 10,
  height = 48,
  ariaLabel,
}: SparklineProps) {
  const width = 100
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={ariaLabel}
      className="h-12 w-full"
    >
      {[0.25, 0.5, 0.75].map((ratio) => (
        <line
          key={ratio}
          x1={0}
          x2={width}
          y1={height * ratio}
          y2={height * ratio}
          className="text-border"
          stroke="currentColor"
          strokeWidth={0.5}
          opacity={0.35}
        />
      ))}
      {series.map((item) => (
        <polyline
          key={item.label}
          points={pointsFor(item.values, max, width, height)}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={item.tone}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  )
}
