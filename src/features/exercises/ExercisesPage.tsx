import { Card } from '@heroui/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exercises } from '@/content/exercises'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import type { BodyRegion } from '@/domain/shared/taxonomy'

const regionOptions: BodyRegion[] = [
  'ankle-foot',
  'knee',
  'hip-adductors',
  'thoracic-spine',
  'shoulder-scapula',
  'wrist-elbow',
  'neck',
  'full-body',
]

export function ExercisesPage() {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const [region, setRegion] = useState<BodyRegion | 'all'>('all')

  const filtered = useMemo(
    () =>
      region === 'all'
        ? exercises
        : exercises.filter((exercise) => exercise.regions.includes(region)),
    [region],
  )

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-2">
        <h1 className="text-2xl font-semibold">{t('pages.exercises.title')}</h1>
        <span className="text-sm text-foreground/60">
          {t('library.count', { count: filtered.length })}
        </span>
      </div>

      <label className="text-sm">
        <span className="sr-only">{t('library.filterByRegion')}</span>
        <select
          className="w-full rounded-md border border-foreground/20 bg-surface px-2 py-2 text-foreground"
          value={region}
          aria-label={t('library.filterByRegion')}
          onChange={(event) =>
            setRegion(event.target.value as BodyRegion | 'all')
          }
        >
          <option value="all">{t('library.allRegions')}</option>
          {regionOptions.map((option) => (
            <option key={option} value={option}>
              {t(`enums.regions.${option}`)}
            </option>
          ))}
        </select>
      </label>

      <p className="text-xs text-foreground/50">{t('library.disclaimer')}</p>

      {filtered.length === 0 ? (
        <p className="text-sm text-foreground/60">{t('library.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {filtered.map((exercise) => (
            <li key={exercise.id}>
              <Card>
                <Card.Header>
                  <Card.Title>{localize(exercise.name, locale)}</Card.Title>
                  <Card.Description>
                    {localize(exercise.summary, locale)}
                  </Card.Description>
                </Card.Header>
                <Card.Content>
                  <div className="flex flex-wrap gap-1">
                    {exercise.regions.map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-foreground/10 px-2 py-0.5 text-xs text-foreground/80"
                      >
                        {t(`enums.regions.${item}`)}
                      </span>
                    ))}
                    {exercise.methods.map((method) => (
                      <span
                        key={method}
                        className="rounded-full bg-accent/10 px-2 py-0.5 text-xs text-accent"
                      >
                        {t(`enums.methods.${method}`)}
                      </span>
                    ))}
                  </div>
                </Card.Content>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
