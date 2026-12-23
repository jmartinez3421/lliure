import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { EmptyState } from '@/components/feedback/EmptyState'
import { Carousel } from '@/components/ui/Carousel'
import { ColorCard } from '@/components/ui/ColorCard'
import { FavoriteButton } from '@/components/ui/FavoriteButton'
import { IconTile } from '@/components/ui/IconTile'
import { ListRow } from '@/components/ui/ListRow'
import { RoutineKindIcon } from '@/components/ui/RoutineKindIcon'
import { SearchField } from '@/components/ui/SearchField'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { routineTone } from '@/components/ui/tones'
import { routines } from '@/content'
import type { CustomRoutine } from '@/domain/profile/types'
import { estimateRoutineMinutes } from '@/domain/routine/duration'
import type {
  RoutineItem,
  RoutineKind,
  RoutineTemplate,
} from '@/domain/routine/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { useFavorites } from '@/hooks/useFavorites'

type Section = 'all' | 'mine' | 'templates'

/** Tarjetas por carrusel; el resto, en «Ver las N». */
const PREVIEW = 8

const COLLECTIONS = ['before', 'focus', 'day', 'recover'] as const
type Collection = (typeof COLLECTIONS)[number]

/** Colección en la que se descubre cada tipo de rutina. */
const COLLECTION_OF: Record<RoutineKind, Collection> = {
  'pre-workout': 'before',
  'pre-crossfit': 'before',
  'pre-combat': 'before',
  universal: 'before',
  focus: 'focus',
  morning: 'day',
  night: 'day',
  recovery: 'recover',
  'post-workout': 'recover',
  mobility: 'recover',
}

export function RoutinesPanel() {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const repositories = useRepositoriesOrNull()
  const { isFavorite, toggle } = useFavorites()
  const [customs, setCustoms] = useState<CustomRoutine[]>([])
  const [query, setQuery] = useState('')
  const [section, setSection] = useState<Section>('all')
  const [openId, setOpenId] = useState<Collection | undefined>(undefined)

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

  const star = (id: string) => (
    <FavoriteButton
      selected={isFavorite('routine', id)}
      onToggle={() => void toggle('routine', id)}
    />
  )
  const minutesOf = (items: RoutineItem[]) =>
    t('routines.minutes', { count: estimateRoutineMinutes(items) })

  const kindLabel = ({ kind, regions }: RoutineTemplate) =>
    kind === 'focus' && regions[0]
      ? t(`enums.regions.${regions[0]}`)
      : t(`enums.routineKinds.${kind}`)

  const asCard = (routine: RoutineTemplate) => (
    <ColorCard
      key={routine.id}
      to={`/routines/${routine.id}`}
      tone={routineTone(routine.kind, routine.regions[0])}
      icon={<RoutineKindIcon kind={routine.kind} region={routine.regions[0]} />}
      title={localize(routine.name, locale)}
      summary={kindLabel(routine)}
      meta={minutesOf(routine.items)}
      action={star(routine.id)}
    />
  )
  const asRow = (routine: RoutineTemplate) => (
    <ListRow
      key={routine.id}
      to={`/routines/${routine.id}`}
      icon={
        <IconTile tone={routineTone(routine.kind, routine.regions[0])}>
          <RoutineKindIcon kind={routine.kind} region={routine.regions[0]} />
        </IconTile>
      }
      title={localize(routine.name, locale)}
      meta={`${kindLabel(routine)} · ${minutesOf(routine.items)}`}
      trailing={star(routine.id)}
      variant="card"
    />
  )

  const searching = query.trim() !== ''
  const collections = COLLECTIONS.map((id) => ({
    id,
    routines: filteredTemplates.filter(
      (routine) => COLLECTION_OF[routine.kind] === id,
    ),
  })).filter((collection) => collection.routines.length > 0)
  const opened = searching
    ? undefined
    : collections.find((collection) => collection.id === openId)

  return (
    <div className="flex flex-col gap-4">
      <SearchField
        value={query}
        onChange={setQuery}
        placeholder={t('routines.search')}
        label={t('routines.search')}
      />

      <div
        role="group"
        aria-label={t('routines.kindFilter')}
        className="segment"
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
          >
            {label}
          </button>
        ))}
      </div>

      {showMine && (filteredCustoms.length > 0 || section === 'mine') ? (
        <section className="flex flex-col gap-2">
          <SectionHeading>{t('routines.mine')}</SectionHeading>
          {filteredCustoms.length === 0 ? (
            <EmptyState
              message={
                searching ? t('routines.noMatches') : t('routines.emptyMine')
              }
              action={
                searching ? undefined : (
                  <Link to="/routines/new" className="button button--primary">
                    {t('routines.new')}
                  </Link>
                )
              }
            />
          ) : (
            filteredCustoms.map((routine) => (
              <ListRow
                key={routine.id}
                to={`/routines/${routine.id}`}
                icon={
                  <IconTile tone="amber">
                    <RoutineKindIcon kind={routine.kind ?? 'focus'} />
                  </IconTile>
                }
                title={localize(routine.name, locale)}
                meta={minutesOf(routine.items)}
                trailing={star(routine.id)}
                variant="card"
              />
            ))
          )}
        </section>
      ) : null}

      {!showTemplates ? null : filteredTemplates.length === 0 ? (
        filteredCustoms.length > 0 && showMine ? null : (
          <EmptyState mood="tired" message={t('routines.noMatches')} />
        )
      ) : searching ? (
        <section className="flex flex-col gap-3">
          <SectionHeading>{t('routines.templates')}</SectionHeading>
          {filteredTemplates.map(asRow)}
        </section>
      ) : opened ? (
        <section className="flex flex-col gap-3">
          <SectionHeading
            action={
              <button
                type="button"
                onClick={() => setOpenId(undefined)}
                className="min-h-11 font-display text-[15px] text-tone-text"
              >
                {t('explore.back')}
              </button>
            }
          >
            {t(`explore.collections.${opened.id}`)}
          </SectionHeading>
          {opened.routines.map(asRow)}
        </section>
      ) : (
        collections.map((collection) => (
          <Carousel
            key={collection.id}
            title={t(`explore.collections.${collection.id}`)}
            action={
              collection.routines.length > 2 ? (
                <button
                  type="button"
                  onClick={() => setOpenId(collection.id)}
                  className="min-h-11 font-display text-[15px] text-tone-text"
                >
                  {t('explore.seeAll', { count: collection.routines.length })}
                </button>
              ) : null
            }
          >
            {collection.routines.slice(0, PREVIEW).map(asCard)}
          </Carousel>
        ))
      )}
    </div>
  )
}
