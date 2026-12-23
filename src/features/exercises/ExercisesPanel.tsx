import { Button } from '@heroui/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import { StaggerItem, StaggerList } from '@/components/motion/Stagger'
import { EmptyState } from '@/components/feedback/EmptyState'
import { FavoriteButton } from '@/components/ui/FavoriteButton'
import { IconTile } from '@/components/ui/IconTile'
import { CheckIcon, FiltersIcon } from '@/components/ui/icons'
import { RegionIcon } from '@/components/ui/RegionIcon'
import { SearchField } from '@/components/ui/SearchField'
import { Tag } from '@/components/ui/Tag'
import { REGION_TONE } from '@/components/ui/tones'
import { useFavorites } from '@/hooks/useFavorites'
import { useProfile } from '@/hooks/useProfile'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { BODY_REGIONS, type Method } from '@/domain/shared/taxonomy'
import { FilterDrawer } from './FilterDrawer'
import {
  EMPTY_FILTERS,
  activeFilterCount,
  filterSummary,
  matchesFilters,
  type ExerciseFilters,
  type FilterContext,
} from './filters'

function unique<T extends string>(values: T[]): T[] {
  return [...new Set(values)].sort()
}

const METHODS: Method[] = [
  'car',
  'dynamic',
  'static',
  'pnf',
  'isometric',
  'loaded-rom',
  'loaded-stretch',
  'eccentric',
  'foam-rolling',
  'breathing',
]

/**
 * Biblioteca de ejercicios: una línea de búsqueda y un único botón de filtros.
 * Todo lo demás vive en el drawer para no cargar la pantalla.
 */
export function ExercisesPanel() {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const { isFavorite, toggle } = useFavorites()
  const { profile } = useProfile()
  const { exercises: catalogExercises, custom } = useExerciseCatalog()

  const [filters, setFilters] = useState<ExerciseFilters>(EMPTY_FILTERS)
  const [drawerOpen, setDrawerOpen] = useState(false)

  // La biblioteca oculta los duplicados documentados (`duplicateOf`); siguen
  // resolviéndose por id/slug en rutinas, logs y detalle.
  const library = useMemo(
    () => catalogExercises.filter((exercise) => !exercise.duplicateOf),
    [catalogExercises],
  )
  const customIds = useMemo(
    () => new Set(custom.map((exercise) => exercise.id)),
    [custom],
  )

  const methodOptions = useMemo(
    () =>
      METHODS.filter((method) =>
        library.some((exercise) => exercise.methods.includes(method)),
      ),
    [library],
  )
  const sportOptions = useMemo(
    () => unique(library.flatMap((exercise) => exercise.sports)),
    [library],
  )
  const capacityOptions = useMemo(
    () => unique(library.flatMap((exercise) => exercise.capacities ?? [])),
    [library],
  )
  const actionOptions = useMemo(
    () => unique(library.flatMap((exercise) => exercise.actions ?? [])),
    [library],
  )
  const phaseOptions = useMemo(
    () => unique(library.flatMap((exercise) => exercise.phases ?? [])),
    [library],
  )

  const context: FilterContext = useMemo(
    () => ({
      isFavorite: (id) => isFavorite('exercise', id),
      customIds,
      profileEquipment: profile?.equipment ?? [],
      locale,
    }),
    [isFavorite, customIds, profile, locale],
  )

  const filtered = useMemo(
    () =>
      library.filter((exercise) => matchesFilters(exercise, filters, context)),
    [library, filters, context],
  )

  const activeCount = activeFilterCount(filters)
  const summary = filterSummary(filters, t)

  function clearFilters() {
    setFilters((current) => ({ ...EMPTY_FILTERS, query: current.query }))
  }

  return (
    <div className="flex flex-col gap-3">
      <SearchField
        value={filters.query}
        onChange={(query) => setFilters((current) => ({ ...current, query }))}
        placeholder={t('exercises.search')}
        label={t('exercises.search')}
      />

      <section aria-labelledby="exercise-zones">
        <h2 id="exercise-zones" className="sr-only">
          {t('explore.zones')}
        </h2>
        <ul className="carousel">
          {BODY_REGIONS.map((region) => {
            const selected = filters.region === region
            return (
              <li key={region}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    setFilters((current) => ({
                      ...current,
                      region: selected ? 'all' : region,
                    }))
                  }
                  className={`tone-${REGION_TONE[region]} block-tone pressable flex h-24 w-32 flex-col items-start justify-between p-3 text-left font-display leading-tight ${
                    selected ? 'ring-4 ring-tone-text/50' : ''
                  }`}
                >
                  {selected ? (
                    <CheckIcon className="size-9" />
                  ) : (
                    <RegionIcon region={region} className="size-9" />
                  )}
                  {t(`enums.regions.${region}`)}
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 text-sm text-muted">
          {activeCount > 0 ? (
            <>
              <span className="truncate">
                <span className="font-semibold text-foreground">
                  {t('exercises.filters.activeCount', { count: activeCount })}
                </span>
                <span className="text-muted"> · {summary.join(', ')}</span>
              </span>
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-11 shrink-0 font-semibold underline underline-offset-4"
              >
                {t('exercises.filters.clear')}
              </button>
            </>
          ) : (
            <span className="truncate">
              {t('exercises.results', { count: filtered.length })}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="chip-key shrink-0"
        >
          <FiltersIcon className="h-4 w-4" />
          {t('exercises.filters.open')}
          {activeCount > 0 ? (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-accent-foreground">
              {activeCount}
            </span>
          ) : null}
        </button>
      </div>

      <p className="text-sm text-muted">{t('library.disclaimer')}</p>

      {filtered.length === 0 ? (
        <EmptyState
          mood="tired"
          message={t('exercises.empty')}
          action={
            activeCount > 0 ? (
              <Button variant="secondary" onPress={clearFilters}>
                {t('exercises.filters.clear')}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <StaggerList className="flex flex-col gap-3">
          {filtered.map((exercise) => {
            return (
              <StaggerItem key={exercise.id}>
                <div className="panel pressable flex items-center gap-1 p-3">
                  <Link
                    to={`/exercises/${exercise.slug}`}
                    aria-labelledby={`exercise-${exercise.id}`}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <IconTile
                      tone={REGION_TONE[exercise.regions[0] ?? 'full-body']}
                    >
                      <RegionIcon region={exercise.regions[0] ?? 'full-body'} />
                    </IconTile>
                    <span className="min-w-0 flex-1">
                      <span
                        id={`exercise-${exercise.id}`}
                        className="line-clamp-2 text-base leading-tight font-semibold"
                      >
                        {localize(exercise.name, locale)}
                      </span>
                      <span className="mt-0.5 line-clamp-2 text-sm leading-snug text-muted">
                        {localize(exercise.summary, locale)}
                      </span>
                      <span className="mt-2 flex flex-wrap gap-1.5">
                        {customIds.has(exercise.id) ? (
                          <Tag tone="accent">{t('customExercises.own')}</Tag>
                        ) : null}
                        {exercise.regions.slice(0, 2).map((item) => (
                          <Tag key={item}>{t(`enums.regions.${item}`)}</Tag>
                        ))}
                        {exercise.methods.slice(0, 1).map((item) => (
                          <Tag key={item} tone="secondary">
                            {t(`enums.methods.${item}`)}
                          </Tag>
                        ))}
                      </span>
                    </span>
                  </Link>
                  <FavoriteButton
                    selected={isFavorite('exercise', exercise.id)}
                    onToggle={() => void toggle('exercise', exercise.id)}
                  />
                </div>
              </StaggerItem>
            )
          })}
        </StaggerList>
      )}

      <FilterDrawer
        isOpen={drawerOpen}
        onOpenChange={setDrawerOpen}
        filters={filters}
        onChange={setFilters}
        onClear={clearFilters}
        resultCount={filtered.length}
        methodOptions={methodOptions}
        sportOptions={sportOptions}
        capacityOptions={capacityOptions}
        actionOptions={actionOptions}
        phaseOptions={phaseOptions}
      />
    </div>
  )
}
