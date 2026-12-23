import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckIcon } from '@/components/ui/icons'
import { toneClass, type Tone } from '@/components/ui/tones'

type TrailStepProps = {
  tone: Tone
  icon: ReactNode
  /** Ya se ha hecho hoy. */
  done?: boolean
  /** El primero no trae camino por encima. */
  first?: boolean
  children: ReactNode
}

/**
 * Parada de la senda del día: un tramo de camino y su hito, que asoma por
 * encima de la tarjeta. Hecho se marca con un visto, no solo con el color.
 */
export function TrailStep({
  tone,
  icon,
  done = false,
  first = false,
  children,
}: TrailStepProps) {
  const { t } = useTranslation()
  return (
    <div className={`${toneClass(tone)} relative ${first ? 'pt-6' : 'pt-14'}`}>
      {first ? null : (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 64"
          className="absolute -top-3 left-3 h-16 w-30 text-tone"
        >
          <path
            d="M88 20C84 34 40 26 34 58"
            fill="none"
            stroke="currentColor"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray="0.1 14"
          />
        </svg>
      )}
      <span
        className={`absolute left-4 z-10 flex size-14 items-center justify-center rounded-full border-4 border-background bg-tone text-tone-ink shadow-[0_4px_0_0_var(--tone-edge)] [&_svg]:size-7 ${first ? 'top-0' : 'top-8'}`}
      >
        {done ? <CheckIcon /> : icon}
        {done ? (
          <span className="sr-only">{t('today.week.doneToday')}</span>
        ) : null}
      </span>
      {children}
    </div>
  )
}
