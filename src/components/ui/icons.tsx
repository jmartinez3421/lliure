type IconProps = {
  className?: string
}

export function PathIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        d="M7 18.5h8.5a3.6 3.6 0 0 0 0-7.2h-7a3.4 3.4 0 0 1 0-6.8H15"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.5"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="5.5" cy="18.5" r="3.5" />
      <circle cx="18" cy="4.8" r="3.3" />
    </svg>
  )
}

export function ExploreIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.9 5.1-3 6.8-6.8 3 3-6.8 6.8-3Z"
      />
      <circle cx="12" cy="12" r="1.5" />
    </svg>
  )
}

export function DenIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M12 3C6.5 3 2 7.6 2 13.3V19a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.7C22 7.6 17.5 3 12 3Zm0 8a4 4 0 0 0-4 4v4h8v-4a4 4 0 0 0-4-4Z"
      />
    </svg>
  )
}

export function FiltersIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h9M17 17h3" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="12" r="2" />
      <circle cx="15" cy="17" r="2" />
    </svg>
  )
}

/** Flecha triangular rellena con esquinas redondeadas (indicador de desplegable). */
export function CaretDownIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 9.5h12L12 16.5z" />
    </svg>
  )
}

export function FlameIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12.7 1.8c.3 3-.9 4.6-2.5 6.2C8.4 9.9 6 12 6 15.3A6.3 6.3 0 0 0 12.2 22c3.7 0 6.3-2.8 6.3-6.5 0-2.7-1.2-4.7-2.4-6.2-.3 1.3-.9 2.1-1.8 2.6.3-3.6-.1-7.3-1.6-10.1Z" />
      <path
        fill="var(--tone-paper)"
        fillOpacity="0.55"
        d="M12.3 13.2c.2 1.7-2.5 2.6-2.5 4.9a2.5 2.5 0 0 0 5 .1c0-2-1.3-3.3-2.5-5Z"
      />
    </svg>
  )
}

export function BoltIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M13.6 1.9 3.9 13.2a1 1 0 0 0 .8 1.6h5.3l-1 6.5c-.2 1 1.1 1.6 1.8.8l9.5-11.4a1 1 0 0 0-.8-1.6h-5.2l1.1-6.5c.2-1-1.1-1.5-1.8-.7Z" />
    </svg>
  )
}

export function WaveIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        d="M3 9.5c2-3 4-3 6 0s4 3 6 0 4-3 6 0M3 16c2-3 4-3 6 0s4 3 6 0 4-3 6 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function BreatheIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 3c2.4 2.2 3.6 4.7 3.6 7.3 0 2.7-1.2 5.2-3.6 7.2-2.4-2-3.6-4.5-3.6-7.2C8.4 7.7 9.6 5.2 12 3Z" />
      <path
        fillOpacity="0.55"
        d="M2 10.5c3.3.2 5.7 1.3 7.2 3.2 1.3 1.7 2.2 3.7 2.8 6.3-3.1.2-5.6-.6-7.4-2.3C2.9 16 2 13.6 2 10.5Zm20 0c-3.3.2-5.7 1.3-7.2 3.2-1.3 1.7-2.2 3.7-2.8 6.3 3.1.2 5.6-.6 7.4-2.3 1.7-1.7 2.6-4.1 2.6-7.2Z"
      />
    </svg>
  )
}

export function ChevronLeftIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m15 6-6 6 6 6" />
    </svg>
  )
}

export function MenuIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  )
}

export function ChevronRightIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  )
}

export function ShieldIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2 4 5.2v6C4 16.2 7.3 20.3 12 22c4.7-1.7 8-5.8 8-10.8v-6L12 2Z" />
      <path
        fill="var(--tone-paper)"
        fillOpacity="0.4"
        d="M12 4.6V19.4c3.3-1.5 5.5-4.5 5.5-8.2V6.9L12 4.6Z"
      />
    </svg>
  )
}

export function CrystalIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 1.5 5 9l7 13.5L19 9l-7-7.5Z" />
      <path
        fill="var(--tone-paper)"
        fillOpacity="0.45"
        d="M12 1.5 8.8 9h6.4L12 1.5Zm0 21L8.8 9H5l7 13.5Z"
      />
    </svg>
  )
}

export function MedalIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path fillOpacity="0.55" d="M5.5 2h13l-3.2 9H8.7L5.5 2Z" />
      <circle cx="12" cy="15" r="7" />
      <path
        fill="var(--tone-paper)"
        fillOpacity="0.75"
        d="m12 10.8 1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4L9.4 19l.5-3-2.2-2.1 3-.4 1.3-2.7Z"
      />
    </svg>
  )
}

export function StarIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M10.7 2.7a1.5 1.5 0 0 1 2.6 0l2.3 4.7 5.2.8a1.5 1.5 0 0 1 .8 2.5l-3.7 3.7.9 5.2a1.5 1.5 0 0 1-2.2 1.5L12 18.7l-4.6 2.4a1.5 1.5 0 0 1-2.2-1.5l.9-5.2-3.7-3.7a1.5 1.5 0 0 1 .8-2.5l5.2-.8 2.3-4.7Z" />
    </svg>
  )
}

export function StarOutlineIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.9L12 3.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        d="m5 12.5 4.5 4.5L19 7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function PlayIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M7 4.8v14.4a1.5 1.5 0 0 0 2.3 1.3l11-7.2a1.5 1.5 0 0 0 0-2.6l-11-7.2A1.5 1.5 0 0 0 7 4.8Z" />
    </svg>
  )
}

export function LockIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        d="M8 11V8a4 4 0 0 1 8 0v3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <rect x="5" y="10" width="14" height="11" rx="3" />
    </svg>
  )
}

export function SunIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="5" />
      <path
        d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.3 1.3M17.7 17.7 19 19M19 5l-1.3 1.3M6.3 17.7 5 19"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function MoonIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M20.5 14.6A9 9 0 0 1 9.4 3.5a.8.8 0 0 0-1-1A10 10 0 1 0 21.5 15.6a.8.8 0 0 0-1-1Z" />
    </svg>
  )
}

export function TargetIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z"
      />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export function LeafIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M20.5 3C11 3 4 7.5 4 14.5c0 1.5.3 2.8.9 4L3 20.5 4.5 22l2-2c1.2.6 2.5 1 4 1C17.5 21 21 13 20.5 3Z" />
      <path
        d="M8 16.5 15 9"
        stroke="var(--tone-paper)"
        strokeOpacity="0.6"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function DumbbellIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect x="4" y="5" width="4.5" height="14" rx="2" />
      <rect x="15.5" y="5" width="4.5" height="14" rx="2" />
      <rect x="1" y="9" width="22" height="6" rx="2" fillOpacity="0.6" />
    </svg>
  )
}

export function TimerIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M9 1.5h6v2.5h-1.5v1.2a8.7 8.7 0 1 1-3 0V4H9V1.5ZM13.3 9h-2.6v5.5h2.6V9Z"
      />
    </svg>
  )
}

export function LotusIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="12" cy="5" r="3" />
      <path d="M12 9c-3 0-4.5 2-5 4.5l-3.5 2A2 2 0 0 0 4.5 19h15a2 2 0 0 0 1-3.5l-3.5-2C16.5 11 15 9 12 9Z" />
    </svg>
  )
}

export function GearIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M10 2h4l.6 2.7 1.9 1.1 2.6-.8 2 3.4-2 1.9v2.2l2 1.9-2 3.4-2.6-.8-1.9 1.1L14 22h-4l-.6-2.9-1.9-1.1-2.6.8-2-3.4 2-1.9v-2.2l-2-1.9 2-3.4 2.6.8 1.9-1.1L10 2Zm2 6.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"
      />
    </svg>
  )
}

export function ChartIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect x="3" y="12" width="5" height="9" rx="1.5" fillOpacity="0.6" />
      <rect x="9.5" y="3" width="5" height="18" rx="1.5" />
      <rect x="16" y="8" width="5" height="13" rx="1.5" fillOpacity="0.6" />
    </svg>
  )
}

export function BoxIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillOpacity="0.6"
        d="M3 9h18v9.5A2.5 2.5 0 0 1 18.5 21h-13A2.5 2.5 0 0 1 3 18.5V9Z"
      />
      <rect x="2" y="3.5" width="20" height="6" rx="2" />
      <rect x="9" y="12" width="6" height="2.5" rx="1.25" />
    </svg>
  )
}

export function BodyIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="12" cy="4" r="3" />
      <path d="M4.5 8.3 9 9.6h6l4.5-1.3a1.5 1.5 0 0 1 .8 2.9L15.5 12.6V20.5a1.5 1.5 0 0 1-3 .2L12 16l-.5 4.7a1.5 1.5 0 0 1-3-.2V12.6l-4.8-1.4a1.5 1.5 0 0 1 .8-2.9Z" />
    </svg>
  )
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function BatteryIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M4 6h13a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3Zm3.5 3v6H16V9H7.5Z"
      />
      <rect x="21" y="9.5" width="2.5" height="5" rx="1.2" />
    </svg>
  )
}

export function PlasterIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="7"
        width="22"
        height="10"
        rx="5"
        transform="rotate(-45 12 12)"
      />
      <rect
        x="8"
        y="8"
        width="8"
        height="8"
        rx="1"
        transform="rotate(-45 12 12)"
        fill="var(--tone-paper)"
        fillOpacity="0.6"
      />
    </svg>
  )
}

export function BandanaIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M2 6c6 2.5 14 2.5 20 0l-1.5 4L12 21 3.5 10 2 6Z" />
      <path
        d="M5 9.5c4.5 1.5 9.5 1.5 14 0"
        fill="none"
        stroke="var(--tone-edge)"
        strokeWidth="1.5"
      />
    </svg>
  )
}

export function HeadbandIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M2 8c6-2.5 11-2.5 16 0v6c-5-2.5-10-2.5-16 0V8Z" />
      <path fillOpacity="0.7" d="m18 9 5-3-1.5 5L23 16l-5-3V9Z" />
    </svg>
  )
}

export function GogglesIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect x="1" y="7" width="22" height="10" rx="5" />
      <rect
        x="4"
        y="9.5"
        width="6.5"
        height="5"
        rx="2.5"
        fill="var(--tone-edge)"
      />
      <rect
        x="13.5"
        y="9.5"
        width="6.5"
        height="5"
        rx="2.5"
        fill="var(--tone-edge)"
      />
    </svg>
  )
}

export function MatIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        d="M7 5h13a2 2 0 0 1 2 2v12H9V8.5A3.5 3.5 0 0 0 7 5Z"
        fillOpacity="0.7"
      />
      <circle cx="5.5" cy="8.5" r="3.5" />
      <path d="M2 8.5V19h7V8.5Z" />
    </svg>
  )
}

/** Girar: una flecha que da la vuelta. */
export function TurnIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M20 12c0 2.8-3.6 5-8 5s-8-2.2-8-5 3.6-5 8-5c2.3 0 4.4.6 5.9 1.6" />
      <path d="M18.5 4v5h-5" />
    </svg>
  )
}

/** Bandana tubular, arrugada en pliegues. */
export function BuffIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M5 4.5c4.5 1.6 9.5 1.6 14 0 1.5 1.5 1 3 .5 4 1.8 1.5 2 3.5 1 5.2.8 2.3-3.5 6.3-8.5 6.3s-9.3-4-8.5-6.3c-1-1.7-.8-3.7 1-5.2-.5-1-1-2.5.5-4Z" />
      <path
        d="M4.5 8.7c4.5 2.2 10.5 2.2 15 0M3.7 13.8c5 2.7 11.6 2.7 16.6 0"
        fill="none"
        stroke="var(--tone-edge)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** Cinta ninja con su placa. */
export function NinjaBandIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillOpacity="0.7"
        d="M1 8.5c5-1.7 12-1.7 17 0l5-2.5-2 4 2 5-5-2.5c-5-1.7-12-1.7-17 0v-4Z"
      />
      <rect x="4" y="6" width="11" height="8.5" rx="1.5" />
      <path
        d="m8 8-1.2 4.5M10.2 8 9 12.5M12.4 8l-1.2 4.5"
        fill="none"
        stroke="var(--tone-edge)"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** Gafas de nieve de una sola lente. */
export function SnowGogglesIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M0 10h3v4H0zM21 10h3v4h-3z" fillOpacity="0.7" />
      <path d="M6 5.5h12a4 4 0 0 1 4 4V13a5 5 0 0 1-5 5c-2.5 0-3-2-5-2s-2.5 2-5 2a5 5 0 0 1-5-5V9.5a4 4 0 0 1 4-4Z" />
      <path
        d="M6.5 8h11a2 2 0 0 1 2 2v2.5a3 3 0 0 1-3 3c-1.7 0-2.5-2-4.5-2s-2.8 2-4.5 2a3 3 0 0 1-3-3V10a2 2 0 0 1 2-2Z"
        fill="var(--tone-edge)"
      />
    </svg>
  )
}

/** Halo de humo: un arco cerrado por arriba, con lenguas hacia fuera. */
export function CloudHaloIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M11 4.2c.2-1.6 1-2.7 2.2-3.7-.2 1.3 0 2.4.7 3.6 1.3.2 2.4.7 3.3 1.4.7-1.4 1.7-2.3 3-2.8-.6 1.4-.8 2.7-.6 4.2.8 1.1 1.2 2.3 1.3 3.6 1-.6 1.9-.9 3-.8-1.3 1-2.3 2.2-3 3.8-.6 2.8-3 4-3 6.3 0 1.3.7 2.3 2 3.2-3 .3-5.3-1.3-5.3-4 0-3.3 3-4.6 3-8.3 0-3.2-2.3-5.2-5.6-5.2S6.4 7.5 6.4 10.7c0 3.7 3 5 3 8.3 0 2.7-2.3 4.3-5.3 4 1.3-.9 2-1.9 2-3.2 0-2.3-2.4-3.5-3-6.3-.7-1.6-1.7-2.8-3-3.8 1.1-.1 2 .2 3 .8.1-1.3.5-2.5 1.3-3.6.2-1.5 0-2.8-.6-4.2 1.3.5 2.3 1.4 3 2.8C8 4.8 9.4 4.3 11 4.2Z" />
    </svg>
  )
}
