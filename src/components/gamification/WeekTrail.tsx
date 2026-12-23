import { useTranslation } from 'react-i18next'
import { CheckIcon } from '@/components/ui/icons'
import type { WeekTrailDay } from '@/domain/profile/goals'

const NODE: Record<WeekTrailDay['state'], string> = {
  done: 'bg-tone text-tone-ink shadow-[0_3px_0_0_var(--tone-edge)]',
  today: 'border-[3px] border-tone-text bg-tone-soft text-tone-text',
  quiet: 'bg-surface-tertiary text-muted',
  ahead: 'border-2 border-dashed border-field-border text-muted',
}

/** Los siete días como un camino que serpentea. */
export function WeekTrail({ days }: { days: WeekTrailDay[] }) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage ?? 'es'
  return (
    <div className="tone-mint relative">
      <svg
        aria-hidden="true"
        viewBox="0 0 350 64"
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-0 h-16 w-full text-border"
      >
        <path
          d="M25 18C50 18 50 44 75 44s25-26 50-26 25 26 50 26 25-26 50-26 25 26 50 26 25-26 50-26"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <ol className="relative grid grid-cols-7">
        {days.map((day, index) => (
          <li
            key={day.date.getDay()}
            aria-current={day.isToday ? 'date' : undefined}
            className="flex flex-col items-center justify-between gap-2"
          >
            <span
              aria-hidden="true"
              className={`flex size-9 items-center justify-center rounded-full ${NODE[day.state]} ${index % 2 ? 'mt-6.5' : 'mb-6.5'}`}
            >
              {day.state === 'done' ? <CheckIcon className="size-5" /> : null}
            </span>
            <span
              aria-hidden="true"
              className={`text-xs uppercase ${day.isToday ? 'font-display text-tone-text' : 'font-semibold text-muted'}`}
            >
              {day.date.toLocaleDateString(locale, { weekday: 'narrow' })}
            </span>
            <span className="sr-only">
              {day.date.toLocaleDateString(locale, { weekday: 'long' })}:{' '}
              {t(
                `today.week.${day.isToday && day.state === 'done' ? 'doneToday' : day.state}`,
              )}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}
