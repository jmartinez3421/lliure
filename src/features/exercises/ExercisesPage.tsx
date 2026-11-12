import { Card } from '@heroui/react'
import { StaggerItem, StaggerList } from '@/components/motion/Stagger'
import { BodyMap } from '@/components/ui/BodyMap'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { Select } from '@/components/ui/Select'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import type {
  BodyRegion,
  Equipment,
  Method,
  Sport,
} from '@/domain/shared/taxonomy'
import type {
  MovementAction,
  MovementCapacity,
  SessionPhase,
} from '@/domain/sports'
import { sportCatalog, sportNameKey } from '@/domain/sports'
import { useFavorites } from '@/hooks/useFavorites'
import { useProfile } from '@/hooks/useProfile'

type Impact = 'none' | 'low' | 'moderate' | 'high'
type AnyFilter<T extends string> = 'all' | T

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
  'loaded-stretch',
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
  'mat',
  'pull-up-bar',
  'steps',
]

const IMPACTS: Impact[] = ['none', 'low', 'moderate', 'high']

function unique<T extends string>(values: T[]): T[] {
  return [...new Set(values)].sort()
}

function FilterSelect<T extends string>({
  id,
  label,
  value,
  options,
  allLabel,
  labelFor,
  onChange,
}: {
  id: string
  label: string
  value: AnyFilter<T>
  options: T[]
  allLabel: string
  labelFor: (value: T) => string
  onChange: (value: AnyFilter<T>) => void
}) {
  return (
    <Select
      id={id}
      value={value}
      aria-label={label}
      onChange={(event) => onChange(event.target.value as AnyFilter<T>)}
    >
      <option value="all">{allLabel}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {labelFor(option)}
        </option>
      ))}
    </Select>
  )
}

export function ExercisesPage() {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const { isFavorite, toggle } = useFavorites()
  const { profile } = useProfile()
  const { exercises: catalogExercises, custom } = useExerciseCatalog()

  const [query, setQuery] = useState('')
  const [region, setRegion] = useState<AnyFilter<BodyRegion>>('all')
  const [method, setMethod] = useState<AnyFilter<Method>>('all')
  const [equipment, setEquipment] = useState<AnyFilter<Equipment>>('all')
  const [sport, setSport] = useState<AnyFilter<Sport>>('all')
  const [capacity, setCapacity] = useState<AnyFilter<MovementCapacity>>('all')
  const [action, setAction] = useState<AnyFilter<MovementAction>>('all')
  const [phase, setPhase] = useState<AnyFilter<SessionPhase>>('all')
  const [impact, setImpact] = useState<AnyFilter<Impact>>('all')
  const [showMoreFilters, setShowMoreFilters] = useState(false)
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [customOnly, setCustomOnly] = useState(false)
  const [showBodyMap, setShowBodyMap] = useState(false)
  const [onlyMyEquipment, setOnlyMyEquipment] = useState(false)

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

  const hasActiveFilter =
    favoritesOnly ||
    customOnly ||
    onlyMyEquipment ||
    region !== 'all' ||
    method !== 'all' ||
    equipment !== 'all' ||
    sport !== 'all' ||
    capacity !== 'all' ||
    action !== 'all' ||
    phase !== 'all' ||
    impact !== 'all'

  const advancedActive = [capacity, action, phase, impact].filter(
    (value) => value !== 'all',
  ).length

  function clearFilters() {
    setFavoritesOnly(false)
    setCustomOnly(false)
    setOnlyMyEquipment(false)
    setRegion('all')
    setMethod('all')
    setEquipment('all')
    setSport('all')
    setCapacity('all')
    setAction('all')
    setPhase('all')
    setImpact('all')
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return library.filter((exercise) => {
      if (favoritesOnly && !isFavorite('exercise', exercise.id)) return false
      if (customOnly && !customIds.has(exercise.id)) return false
      if (onlyMyEquipment && profile) {
        const required = exercise.equipment.filter((item) => item !== 'none')
        if (!required.every((item) => profile.equipment.includes(item))) {
          return false
        }
      }
      if (region !== 'all' && !exercise.regions.includes(region)) return false
      if (method !== 'all' && !exercise.methods.includes(method)) return false
      if (equipment !== 'all' && !exercise.equipment.includes(equipment)) {
        return false
      }
      if (sport !== 'all' && !exercise.sports.includes(sport)) return false
      if (
        capacity !== 'all' &&
        !(exercise.capacities ?? []).includes(capacity)
      ) {
        return false
      }
      if (action !== 'all' && !(exercise.actions ?? []).includes(action)) {
        return false
      }
      if (phase !== 'all' && !(exercise.phases ?? []).includes(phase)) {
        return false
      }
      if (impact !== 'all' && exercise.impact !== impact) return false
      if (q) {
        const haystack = [
          localize(exercise.name, locale),
          localize(exercise.summary, locale),
          ...exercise.aliases,
          ...exercise.goals,
          ...exercise.regions,
          ...(exercise.capacities ?? []),
          ...(exercise.actions ?? []),
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [
    library,
    query,
    favoritesOnly,
    customOnly,
    customIds,
    onlyMyEquipment,
    profile,
    isFavorite,
    region,
    method,
    equipment,
    sport,
    capacity,
    action,
    phase,
    impact,
    locale,
  ])

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-2">
        <h1 className="text-2xl font-semibold">{t('pages.exercises.title')}</h1>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link
            to="/exercises/new"
            className="rounded-md bg-accent-soft px-3 py-2 text-sm text-accent"
          >
            {t('customExercises.new')}
          </Link>
          <span className="text-sm text-muted">
            {t('exercises.results', { count: filtered.length })}
          </span>
        </div>
      </div>

      <input
        type="search"
        value={query}
        placeholder={t('exercises.search')}
        aria-label={t('exercises.search')}
        onChange={(event) => setQuery(event.target.value)}
        className="rounded-md border border-field-border bg-surface px-3 py-2 text-foreground"
      />

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <FilterSelect
          id="filter-region"
          label={t('exercises.filters.region')}
          value={region}
          options={REGIONS}
          allLabel={t('exercises.filters.allRegions')}
          labelFor={(value) => t(`enums.regions.${value}`)}
          onChange={setRegion}
        />
        <FilterSelect
          id="filter-sport"
          label={t('exercises.filters.sport')}
          value={sport}
          options={sportOptions}
          allLabel={t('exercises.filters.allSports')}
          labelFor={(value) => t(sportNameKey(sportCatalog, value))}
          onChange={setSport}
        />
        <FilterSelect
          id="filter-method"
          label={t('exercises.filters.method')}
          value={method}
          options={methodOptions}
          allLabel={t('exercises.filters.allMethods')}
          labelFor={(value) => t(`enums.methods.${value}`)}
          onChange={setMethod}
        />
        <FilterSelect
          id="filter-equipment"
          label={t('exercises.filters.equipment')}
          value={equipment}
          options={EQUIPMENT}
          allLabel={t('exercises.filters.allEquipment')}
          labelFor={(value) => t(`enums.equipment.${value}`)}
          onChange={setEquipment}
        />
        <button
          type="button"
          aria-pressed={onlyMyEquipment}
          onClick={() => setOnlyMyEquipment((current) => !current)}
          className={[
            'rounded-md border px-3 py-2 text-sm transition-colors',
            onlyMyEquipment
              ? 'border-accent bg-accent-soft text-accent'
              : 'border-field-border text-muted hover:text-foreground',
          ].join(' ')}
        >
          {t('exercises.filters.myEquipment')}
        </button>
        <button
          type="button"
          aria-expanded={showBodyMap}
          onClick={() => setShowBodyMap((current) => !current)}
          className="rounded-md border border-field-border px-3 py-2 text-sm text-muted transition-colors hover:text-foreground"
        >
          {t('exercises.filters.bodyMap')}
        </button>
        <button
          type="button"
          aria-pressed={favoritesOnly}
          onClick={() => setFavoritesOnly((current) => !current)}
          className={[
            'rounded-md border px-3 py-2 text-sm transition-colors',
            favoritesOnly
              ? 'border-accent bg-accent-soft text-accent'
              : 'border-field-border text-muted hover:text-foreground',
          ].join(' ')}
        >
          {t('exercises.filters.favorites')}
        </button>
        <label className="flex min-h-11 items-center gap-2 rounded-md border border-field-border px-3 py-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={customOnly}
            onChange={(event) => setCustomOnly(event.target.checked)}
            style={{ accentColor: 'var(--accent)' }}
          />
          <span>{t('customExercises.mine')}</span>
        </label>
        <button
          type="button"
          aria-expanded={showMoreFilters}
          onClick={() => setShowMoreFilters((current) => !current)}
          className="rounded-md border border-field-border px-3 py-2 text-sm text-muted transition-colors hover:text-foreground"
        >
          {showMoreFilters
            ? t('exercises.filters.less')
            : t('exercises.filters.more')}
          {advancedActive > 0 ? ` (${advancedActive})` : ''}
        </button>
        {showMoreFilters ? (
          <>
            <FilterSelect
              id="filter-capacity"
              label={t('exercises.filters.capacity')}
              value={capacity}
              options={capacityOptions}
              allLabel={t('exercises.filters.allCapacities')}
              labelFor={(value) => t(`enums.capacities.${value}`)}
              onChange={setCapacity}
            />
            <FilterSelect
              id="filter-action"
              label={t('exercises.filters.action')}
              value={action}
              options={actionOptions}
              allLabel={t('exercises.filters.allActions')}
              labelFor={(value) => t(`enums.actions.${value}`)}
              onChange={setAction}
            />
            <FilterSelect
              id="filter-phase"
              label={t('exercises.filters.phase')}
              value={phase}
              options={phaseOptions}
              allLabel={t('exercises.filters.allPhases')}
              labelFor={(value) => t(`enums.phases.${value}`)}
              onChange={setPhase}
            />
            <FilterSelect
              id="filter-impact"
              label={t('exercises.filters.impact')}
              value={impact}
              options={IMPACTS}
              allLabel={t('exercises.filters.allImpacts')}
              labelFor={(value) => t(`enums.impacts.${value}`)}
              onChange={setImpact}
            />
          </>
        ) : null}
        {hasActiveFilter ? (
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-md border border-field-border px-3 py-2 text-sm text-muted transition-colors hover:text-foreground"
          >
            {t('exercises.filters.clear')}
          </button>
        ) : null}
      </div>

      {showBodyMap ? (
        <BodyMap
          label={t('exercises.filters.bodyMap')}
          selected={region === 'all' ? [] : [region]}
          onToggle={(value, selected) => setRegion(selected ? value : 'all')}
        />
      ) : null}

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
                      {customIds.has(exercise.id) ? (
                        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent">
                          {t('customExercises.own')}
                        </span>
                      ) : null}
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
