/** Tundra al fondo de Floki: montes, pinos y el astro de la hora. */
export function TundraScene({ night = false }: { night?: boolean }) {
  const ink = 'var(--tone-ink)'
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 200"
      preserveAspectRatio="xMidYMax slice"
      className="pointer-events-none absolute inset-0 size-full"
    >
      {night ? (
        <g fill={ink}>
          <path
            fillOpacity="0.85"
            transform="translate(-78 8)"
            d="M318 46a21 21 0 0 1-27-27 21 21 0 1 0 27 27Z"
          />
          <g fillOpacity="0.6">
            <circle cx="246" cy="22" r="2" />
            <circle cx="206" cy="46" r="1.6" />
            <circle cx="340" cy="78" r="1.8" />
            <circle cx="156" cy="18" r="1.6" />
          </g>
        </g>
      ) : (
        <circle cx="292" cy="34" r="20" fill="var(--tone-amber)" />
      )}
      <path
        fill={ink}
        fillOpacity="0.12"
        d="M0 140 70 84l48 40 78-62 58 64 40-34 66 58v60H0Z"
      />
      <path fill={ink} fillOpacity="0.5" d="m196 62 20 22-11 6-9-6-9 8-17-9Z" />
      <g fill="var(--tone-edge)" fillOpacity="0.55">
        <path d="m262 104 15 30h-9l12 26h-36l12-26h-9Z" />
        <path d="m322 92 18 36h-11l14 32h-42l14-32h-11Z" />
        <path d="m18 108 14 28h-8l11 24H1l11-24H4Z" />
      </g>
      <path
        fill="var(--tone-edge)"
        d="M0 164c60-16 120-14 190-4s120 6 170-6v46H0Z"
      />
    </svg>
  )
}
