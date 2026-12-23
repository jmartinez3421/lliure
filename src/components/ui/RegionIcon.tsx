import type { BodyRegion } from '@/domain/shared/taxonomy'

/** Dónde cae cada zona sobre la silueta (viewBox 24×24). */
const SPOTS: Record<BodyRegion, readonly (readonly [number, number])[]> = {
  neck: [[12, 7.6]],
  'shoulder-scapula': [
    [7.6, 9.4],
    [16.4, 9.4],
  ],
  'thoracic-spine': [[12, 11.2]],
  'wrist-elbow': [
    [3.6, 9.4],
    [20.4, 9.4],
  ],
  'hip-adductors': [[12, 14.8]],
  knee: [
    [9.7, 17.2],
    [14.3, 17.2],
  ],
  'ankle-foot': [
    [9.7, 21],
    [14.3, 21],
  ],
  'full-body': [],
}

/** Silueta con la zona señalada; cuerpo entero va lleno. */
export function RegionIcon({
  region,
  className,
}: {
  region: BodyRegion
  className?: string
}) {
  const spots = SPOTS[region]
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <g opacity={spots.length > 0 ? 0.55 : 1}>
        <circle cx="12" cy="4" r="3" />
        <path d="M4.5 8.3 9 9.6h6l4.5-1.3a1.5 1.5 0 0 1 .8 2.9l-4.8 1.4v7.9a1.5 1.5 0 0 1-3 .2L12 16l-.5 4.7a1.5 1.5 0 0 1-3-.2v-7.9l-4.8-1.4a1.5 1.5 0 0 1 .8-2.9Z" />
      </g>
      {spots.map(([cx, cy]) => (
        <circle key={cx} cx={cx} cy={cy} r={spots.length > 1 ? 2.6 : 3.2} />
      ))}
    </svg>
  )
}
