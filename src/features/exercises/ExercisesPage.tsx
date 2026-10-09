import { Card } from '@heroui/react'
import { StaggerItem, StaggerList } from '@/components/motion/Stagger'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { exercises } from '@/content'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import type { BodyRegion, Equipment, Method } from '@/domain/shared/taxonomy'
import { useFavorites } from '@/hooks/useFavorites'

const REGIONS: BodyRegion[] = [
  'ankle-foot',
  'knee',
  'hip-adductors',
  'thoracic-spine',
  'shoulder-scapula',
  'wrist-elbow',
  'neck',
  'full-body',
]

const METHODS: Method[] = [
  'car',
  'dynamic',
  'static',
  'pnf',
  'isometric',
  'loaded-rom',
  'eccentric',
  'foam-rolling',
  'breathing',
]

const EQUIPMENT: Equipment[] = [
  'none',
  'wall',
  'band',
  'pvc',
  'bar',
  'bench',
  'box',
  'foam-roller',
  'kettlebell',
  'dumbbell',
  'chair',
  'towel',
  'slider',
]

export function ExercisesPage() {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const { isFavorite, toggle } = useFavorites()

  const [query, setQuery] = useState('')
  const [region, setRegion] = useState<'all' | BodyRegion>('all')
  const [method, setMethod] = useState<'all' | Method>('all')
  const [equipment, setEquipment] = useState<'all' | Equipment>('all')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return exercises.filter((exercise) => {
      if (region !== 'all' && !exercise.regions.includes(region)) return false
      if (method !== 'all' && !exercise.methods.includes(method)) return false
      if (equipment !== 'all' && !exercise.equipment.includes(equipment)) {
        return false
      }
      if (q) {
        const name = localize(exercise.name, locale).toLowerCase()
        const aliasMatch = exercise.aliases.some((alias) =>
          alias.toLowerCase().includes(q),
        )
        if (!name.includes(q) && !aliasMatch) return false
      }
      return true
    })
  }, [query, region, method, equipment, locale])

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-2">
        <h1 className="text-2xl font-semibold">{t('pages.exercises.title')}</h1>
        <span className="text-sm text-muted">
          {t('exercises.results', { count: filtered.length })}
        </span>
      </div>

      <input
        type="search"
        value={query}
        placeholder={t('exercises.search')}
        aria-label={t('exercises.search')}
        onChange={(event) => setQuery(event.target.value)}
        className="rounded-md border border-field-border bg-surface px-3 py-2 text-foreground"
      />

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <select
          value={region}
          aria-label={t('exercises.filters.region')}
          onChange={(event) =>
            setRegion(event.target.value as 'all' | BodyRegion)
          }
          className="rounded-md border border-field-border bg-surface px-2 py-2 text-sm text-foreground"
        >
          <option value="all">{t('exercises.filters.allRegions')}</option>
          {REGIONS.map((item) => (
            <option key={item} value={item}>
              {t(`enums.regions.${item}`)}
            </option>
          ))}
        </select>

        <select
          value={method}
          aria-label={t('exercises.filters.method')}
          onChange={(event) => setMethod(event.target.value as 'all' | Method)}
          className="rounded-md border border-field-border bg-surface px-2 py-2 text-sm text-foreground"
        >
          <option value="all">{t('exercises.filters.allMethods')}</option>
          {METHODS.map((item) => (
            <option key={item} value={item}>
              {t(`enums.methods.${item}`)}
            </option>
          ))}
        </select>

        <select
          value={equipment}
          aria-label={t('exercises.filters.equipment')}
          onChange={(event) =>
            setEquipment(event.target.value as 'all' | Equipment)
          }
          className="rounded-md border border-field-border bg-surface px-2 py-2 text-sm text-foreground"
        >
          <option value="all">{t('exercises.filters.allEquipment')}</option>
          {EQUIPMENT.map((item) => (
            <option key={item} value={item}>
              {t(`enums.equipment.${item}`)}
            </option>
          ))}
        </select>
      </div>

      <p className="text-xs text-muted">{t('library.disclaimer')}</p>

      {filtered.length === 0 ? (
        <p className="text-sm text-muted">{t('exercises.empty')}</p>
      ) : (
        <StaggerList className="flex flex-col gap-3">
          {filtered.map((exercise) => {
            const favorite = isFavorite('exercise', exercise.id)
            return (
              <StaggerItem key={exercise.id}>
                <Card className="relative">
                  <Card.Header>
                    <div className="flex items-start justify-between gap-2">
                      <SectionTitle>
                        <Link
                          to={`/exercises/${exercise.slug}`}
                          className="underline-offset-2 hover:underline after:absolute after:inset-0 after:content-['']"
                        >
                          {localize(exercise.name, locale)}
                        </Link>
                      </SectionTitle>
                      <button
                        type="button"
                        aria-pressed={favorite}
                        aria-label={
                          favorite ? t('favorites.remove') : t('favorites.add')
                        }
                        onClick={() => {
                          void toggle('exercise', exercise.id)
                        }}
                        className="relative z-10 text-lg leading-none"
                      >
                        {favorite ? '★' : '☆'}
                      </button>
                    </div>
                    <Card.Description>
                      {localize(exercise.summary, locale)}
                    </Card.Description>
                  </Card.Header>
                  <Card.Content>
                    <div className="flex flex-wrap gap-1">
                      {exercise.regions.map((item) => (
                        <span
                          key={item}
                          className="rounded-full bg-surface-secondary px-2 py-0.5 text-xs text-muted"
                        >
                          {t(`enums.regions.${item}`)}
                        </span>
                      ))}
                      {exercise.methods.map((item) => (
                        <span
                          key={item}
                          className="rounded-full bg-brand-secondary/15 px-2 py-0.5 text-xs text-brand-secondary"
                        >
                          {t(`enums.methods.${item}`)}
                        </span>
                      ))}
                    </div>
                  </Card.Content>
                </Card>
              </StaggerItem>
            )
          })}
        </StaggerList>
      )}
    </section>
  )
}
