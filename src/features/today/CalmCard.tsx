import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { CalmSuggestion } from '@/domain/gamification'

/** Una práctica de Calma para este momento, con la duración a un toque. */
export function CalmCard({ suggestion }: { suggestion: CalmSuggestion }) {
  const { t } = useTranslation()
  const id = useId()
  const { slug, minutes } = suggestion
  return (
    <section
      aria-labelledby={id}
      className="tone-aurora block-tone flex flex-col gap-3 p-4 pt-3"
    >
      <div>
        <h2 id={id}>
          <span className="block pl-16 text-sm">{t('floki.calmCard')}</span>
          <span className="mt-2 block text-2xl leading-tight">
            {t(`floki.calm.${slug}.title`)}
          </span>
        </h2>
        <p className="text-[15px]">{t(`floki.calm.${slug}.reason`)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {minutes.map((value) => (
          <Link
            key={value}
            to={`/wellness/play/${slug}?min=${value}`}
            className="chip-key"
          >
            {t('calm.minutes', { count: value })}
          </Link>
        ))}
        <Link
          to="/wellness"
          className="ml-auto flex min-h-11 items-center text-sm font-semibold underline underline-offset-4"
        >
          {t('floki.badges.all')}
        </Link>
      </div>
    </section>
  )
}
