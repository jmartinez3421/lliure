import { Card } from '@heroui/react'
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
    <Card role="region" aria-labelledby={id}>
      <Card.Header>
        <h2 id={id}>
          <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-wellness-aurora">
            {t('floki.calmCard')}
          </span>
          <span className="mt-0.5 block text-base font-semibold">
            {t(`floki.calm.${slug}.title`)}
          </span>
        </h2>
        <Card.Description>{t(`floki.calm.${slug}.reason`)}</Card.Description>
      </Card.Header>
      <Card.Content className="flex flex-row flex-wrap items-center gap-2">
        {minutes.map((value) => (
          <Link
            key={value}
            to={`/wellness/play/${slug}?min=${value}`}
            className="flex min-h-11 items-center rounded-full border border-field-border px-4 text-sm font-medium"
          >
            {t('calm.minutes', { count: value })}
          </Link>
        ))}
        <Link
          to="/wellness"
          className="ml-auto flex min-h-11 items-center text-sm font-medium text-muted underline-offset-4 hover:underline"
        >
          {t('floki.badges.all')}
        </Link>
      </Card.Content>
    </Card>
  )
}
