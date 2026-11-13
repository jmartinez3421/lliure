import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { ListRow } from '@/components/ui/ListRow'
import { SearchField } from '@/components/ui/SearchField'
import { ScreenHeader } from '@/components/ui/ScreenHeader'
import { routines } from '@/content'
import type { CustomRoutine } from '@/domain/profile/types'
import { estimateRoutineMinutes } from '@/domain/routine/duration'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { useFavorites } from '@/hooks/useFavorites'

type Section = 'all' | 'mine' | 'templates'

export function RoutinesPage() {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const repositories = useRepositoriesOrNull()
  const { isFavorite, toggle } = useFavorites()
  const [customs, setCustoms] = useState<CustomRoutine[]>([])
  const [query, setQuery] = useState('')
  const [section, setSection] = useState<Section>('all')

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
      return !q || localize(routine.name, locale).toLowerCase().includes(q)
    })
  }, [query, locale])

  const filteredCustoms = useMemo(() => {
    const q = query.trim().toLowerCase()
    return customs.filter(
      (routine) =>
        !q || localize(routine.name, locale).toLowerCase().includes(q),
    )
  }, [customs, query, locale])

  const showMine = section !== 'templates'
  const showTemplates = section !== 'mine'

  function star(id: string) {
    const favorite = isFavorite('routine', id)
    return (
      <button
        type="button"
        aria-pressed={favorite}
        aria-label={favorite ? t('favorites.remove') : t('favorites.add')}
        onClick={() => {
          void toggle('routine', id)
        }}
        className="relative flex size-8 items-center justify-center rounded-full text-lg before:absolute before:-inset-1.5 before:content-['']"
      >
        <span aria-hidden>{favorite ? '★' : '☆'}</span>
      </button>
    )
  }

  return (
    <section className="flex flex-col gap-4">
      <ScreenHeader
        title={t('pages.routines.title')}
        action={
          <div className="flex items-center gap-3">
            <Link
              to="/programs"
              className="flex min-h-11 items-center text-sm font-medium text-muted"
            >
              {t('programs.title')}
            </Link>
            <Link
              to="/routines/new"
              className="flex min-h-11 items-center text-sm font-medium text-accent"
            >
              {t('routines.new')}
            </Link>
          </div>
        }
      />

      <SearchField
        value={query}
        onChange={setQuery}
        placeholder={t('routines.search')}
        label={t('routines.search')}
      />

      <div
        role="group"
        aria-label={t('routines.kindFilter')}
        className="flex gap-1 rounded-full bg-surface-secondary p-1"
      >
        {(
          [
            ['all', t('routines.all')],
            ['mine', t('routines.mine')],
            ['templates', t('routines.templates')],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={section === value}
            onClick={() => setSection(value)}
            className={[
              'min-h-9 flex-1 rounded-full px-2 text-[12.5px] transition-colors',
              section === value
                ? 'bg-surface font-semibold text-foreground shadow-sm'
                : 'font-medium text-muted',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>

      {showMine ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-[15px] font-semibold">{t('routines.mine')}</h2>
          {filteredCustoms.length === 0 ? (
            <p className="text-sm text-muted">{t('routines.emptyMine')}</p>
          ) : (
            <div className="flex flex-col gap-2">
              {filteredCustoms.map((routine) => (
                <ListRow
                  key={routine.id}
                  to={`/routines/${routine.id}`}
                  title={localize(routine.name, locale)}
                  meta={t('routines.minutes', {
                    count: estimateRoutineMinutes(routine.items),
                  })}
                  trailing={star(routine.id)}
                  variant="card"
                />
              ))}
            </div>
          )}
        </section>
      ) : null}

      {showTemplates ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-[15px] font-semibold">
            {t('routines.templates')}
          </h2>
          {filteredTemplates.length === 0 ? (
            <p className="text-sm text-muted">{t('routines.noMatches')}</p>
          ) : (
            <div className="flex flex-col gap-2">
              {filteredTemplates.map((routine) => (
                <ListRow
                  key={routine.id}
                  to={`/routines/${routine.id}`}
                  title={localize(routine.name, locale)}
                  meta={`${t(`enums.routineKinds.${routine.kind}`)} · ${t(
                    'routines.minutes',
                    { count: estimateRoutineMinutes(routine.items) },
                  )}`}
                  trailing={star(routine.id)}
                  variant="card"
                />
              ))}
            </div>
          )}
        </section>
      ) : null}
    </section>
  )
}
