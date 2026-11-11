import { Card } from '@heroui/react'
import { StaggerItem, StaggerList } from '@/components/motion/Stagger'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { routines } from '@/content'
import type { CustomRoutine } from '@/domain/profile/types'
import { estimateRoutineMinutes } from '@/domain/routine/duration'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { useFavorites } from '@/hooks/useFavorites'

function RoutineCard({
  to,
  name,
  meta,
  favorite,
  onToggleFavorite,
}: {
  to: string
  name: string
  meta: string
  favorite: boolean
  onToggleFavorite: () => void
}) {
  const { t } = useTranslation()
  return (
    <Card className="relative">
      <Card.Header>
        <div className="flex items-start justify-between gap-2">
          <SectionTitle>
            <Link
              to={to}
              className="underline-offset-2 hover:underline after:absolute after:inset-0 after:content-['']"
            >
              {name}
            </Link>
          </SectionTitle>
          <button
            type="button"
            aria-pressed={favorite}
            aria-label={favorite ? t('favorites.remove') : t('favorites.add')}
            onClick={onToggleFavorite}
            className="relative z-10 text-lg leading-none"
          >
            {favorite ? '★' : '☆'}
          </button>
        </div>
        <Card.Description>{meta}</Card.Description>
      </Card.Header>
    </Card>
  )
}

export function RoutinesPage() {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const repositories = useRepositoriesOrNull()
  const { isFavorite, toggle } = useFavorites()
  const [customs, setCustoms] = useState<CustomRoutine[]>([])
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<string>('all')

  useEffect(() => {
    if (!repositories) return
    let active = true
    repositories.routines
      .listCustom()
      .then((list) => {
        if (active) setCustoms(list)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [repositories])

  const filteredTemplates = useMemo(() => {
    const q = query.trim().toLowerCase()
    return routines.filter((routine) => {
      if (routine.deprecated) return false
      if (kind !== 'all' && routine.kind !== kind) return false
      return !q || localize(routine.name, locale).toLowerCase().includes(q)
    })
  }, [query, kind, locale])

  const filteredCustoms = useMemo(() => {
    const q = query.trim().toLowerCase()
    return customs.filter(
      (routine) =>
        !q || localize(routine.name, locale).toLowerCase().includes(q),
    )
  }, [customs, query, locale])

  const kinds = useMemo(
    () =>
      [
        ...new Set(
          routines
            .filter((routine) => !routine.deprecated)
            .map((routine) => routine.kind),
        ),
      ].sort(),
    [],
  )

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-2">
        <h1 className="text-2xl font-semibold">{t('pages.routines.title')}</h1>
        <div className="flex gap-2">
          <Link
            to="/programs"
            className="rounded-md border border-field-border px-3 py-2 text-sm text-muted"
          >
            {t('programs.title')}
          </Link>
          <Link
            to="/routines/new"
            className="rounded-md bg-accent-soft px-3 py-2 text-sm text-accent"
          >
            {t('routines.new')}
          </Link>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="search"
          value={query}
          placeholder={t('routines.search')}
          aria-label={t('routines.search')}
          onChange={(event) => setQuery(event.target.value)}
          className="min-w-0 flex-1 rounded-md border border-field-border bg-surface px-3 py-2 text-foreground"
        />
        <select
          value={kind}
          aria-label={t('routines.kindFilter')}
          onChange={(event) => setKind(event.target.value)}
          className="rounded-md border border-field-border bg-surface px-3 py-2 text-foreground"
        >
          <option value="all">{t('routines.allKinds')}</option>
          {kinds.map((option) => (
            <option key={option} value={option}>
              {t(`enums.routineKinds.${option}`)}
            </option>
          ))}
        </select>
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">{t('routines.mine')}</h2>
        {filteredCustoms.length === 0 ? (
          <p className="text-sm text-muted">{t('routines.emptyMine')}</p>
        ) : (
          <StaggerList className="flex flex-col gap-2">
            {filteredCustoms.map((routine) => (
              <StaggerItem key={routine.id}>
                <RoutineCard
                  to={`/routines/${routine.id}`}
                  name={localize(routine.name, locale)}
                  meta={t('routines.minutes', {
                    count: estimateRoutineMinutes(routine.items),
                  })}
                  favorite={isFavorite('routine', routine.id)}
                  onToggleFavorite={() => {
                    void toggle('routine', routine.id)
                  }}
                />
              </StaggerItem>
            ))}
          </StaggerList>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">{t('routines.templates')}</h2>
        {filteredTemplates.length === 0 ? (
          <p className="text-sm text-muted">{t('routines.noMatches')}</p>
        ) : (
          <StaggerList className="flex flex-col gap-2">
            {filteredTemplates.map((routine) => (
              <StaggerItem key={routine.id}>
                <RoutineCard
                  to={`/routines/${routine.id}`}
                  name={localize(routine.name, locale)}
                  meta={`${t(`enums.routineKinds.${routine.kind}`)} · ${t(
                    'routines.minutes',
                    { count: estimateRoutineMinutes(routine.items) },
                  )}`}
                  favorite={isFavorite('routine', routine.id)}
                  onToggleFavorite={() => {
                    void toggle('routine', routine.id)
                  }}
                />
              </StaggerItem>
            ))}
          </StaggerList>
        )}
      </section>
    </section>
  )
}
