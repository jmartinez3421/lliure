import { Button, Card } from '@heroui/react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { NumberInput } from '@/components/ui/NumberInput'
import { PageHeader } from '@/components/ui/PageHeader'
import { SearchField } from '@/components/ui/SearchField'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { Select } from '@/components/ui/Select'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { TextField } from '@/components/ui/TextField'
import { FiltersIcon } from '@/components/ui/icons'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { routines } from '@/content'
import { DEFAULT_SET_REST_SECONDS } from '@/domain/profile/types'
import { CustomExerciseDialog } from '@/features/exercises/CustomExerciseDialog'
import type { Prescription, PrescriptionUnit } from '@/domain/exercise/types'
import type { CustomRoutine } from '@/domain/profile/types'
import { estimateRoutineMinutes } from '@/domain/routine/duration'
import type { RoutineItem, RoutineKind } from '@/domain/routine/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { useProfile } from '@/hooks/useProfile'
import { customRoutineFromTemplate } from './adaptTemplate'
import { BuilderFilterDrawer } from './BuilderFilterDrawer'
import {
  EMPTY_BUILDER_FILTERS,
  activeBuilderFilterCount,
  builderFilterLabels,
  type BuilderFilters,
} from './builder-filters'
import { newId } from '@/lib/id'
import { formatPrescription } from '@/lib/prescription'
import { nowIso } from '@/lib/time'

const UNITS: PrescriptionUnit[] = ['reps', 'seconds', 'breaths', 'meters']

/**
 * Las rutinas propias usan el descanso configurado en el perfil y no guardan
 * tempo ni RPE: se limpian de la prescripción al entrar en el constructor.
 */
function routinePrescription(prescription: Prescription): Prescription {
  return {
    ...prescription,
    restSeconds: undefined,
    tempo: undefined,
    targetRpe: undefined,
  }
}

function normalizeItems(items: RoutineItem[]): RoutineItem[] {
  return items.map((item) =>
    item.prescription
      ? { ...item, prescription: routinePrescription(item.prescription) }
      : item,
  )
}

export function RoutineBuilderPage() {
  const { id } = useParams<{ id: string }>()
  const editing = Boolean(id)
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const repositories = useRepositoriesOrNull()
  const { profile } = useProfile()
  const { exercises, byId } = useExerciseCatalog()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const fromId = searchParams.get('from')
  const fromTemplate =
    !editing && fromId
      ? routines.find(
          (routine) => routine.id === fromId || routine.slug === fromId,
        )
      : undefined

  const [adapted] = useState(() =>
    fromTemplate
      ? customRoutineFromTemplate(fromTemplate, {
          id: newId(),
          now: nowIso(),
        })
      : undefined,
  )
  const [name, setName] = useState(
    adapted ? localize(adapted.name, locale) : '',
  )
  const [nameLocales, setNameLocales] = useState(adapted?.name)
  const [items, setItems] = useState<RoutineItem[]>(() =>
    normalizeItems(adapted?.items ?? []),
  )
  const [kind, setKind] = useState<RoutineKind | undefined>(adapted?.kind)
  const [createdAt, setCreatedAt] = useState<string | undefined>(undefined)
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<BuilderFilters>(EMPTY_BUILDER_FILTERS)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const needsLoad = Boolean(editing && repositories && id)
  const [loaded, setLoaded] = useState(!needsLoad)
  const [error, setError] = useState<string | undefined>(undefined)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (!needsLoad || !repositories || !id) return
    let active = true
    repositories.routines
      .listCustom()
      .then((list) => {
        if (!active) return
        const existing = list.find((routine) => routine.id === id)
        if (existing) {
          setName(localize(existing.name, locale))
          setNameLocales(existing.name)
          setItems(normalizeItems(existing.items))
          setKind(existing.kind)
          setCreatedAt(existing.createdAt)
        }
        setLoaded(true)
      })
      .catch(() => {
        if (active) setLoaded(true)
      })
    return () => {
      active = false
    }
  }, [needsLoad, repositories, id, locale])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return exercises.filter((exercise) => {
      if (
        filters.region !== 'all' &&
        !exercise.regions.includes(filters.region)
      ) {
        return false
      }
      if (
        filters.equipment !== 'all' &&
        !exercise.equipment.includes(filters.equipment)
      ) {
        return false
      }
      if (
        filters.method !== 'all' &&
        !exercise.methods.includes(filters.method)
      ) {
        return false
      }
      return (
        !q ||
        localize(exercise.name, locale).toLowerCase().includes(q) ||
        exercise.aliases.some((alias) => alias.toLowerCase().includes(q))
      )
    })
  }, [exercises, query, locale, filters])

  const results = useMemo(() => filtered.slice(0, 8), [filtered])

  const activeCount = activeBuilderFilterCount(filters)
  const summary = builderFilterLabels(filters, t)
  const searching = Boolean(query.trim())
  const filtering = searching || activeCount > 0
  const restSeconds = profile?.setRestSeconds ?? DEFAULT_SET_REST_SECONDS

  function exerciseName(exerciseId: string): string {
    const exercise = byId.get(exerciseId)
    return exercise ? localize(exercise.name, locale) : exerciseId
  }

  function addExercise(exerciseId: string) {
    const exercise = byId.get(exerciseId)
    if (!exercise) return
    setItems((current) => [
      ...current,
      {
        kind: 'exercise',
        exerciseId,
        prescription: routinePrescription(exercise.defaultPrescription),
      },
    ])
    setQuery('')
  }

  function patchItem(index: number, patch: Partial<Prescription>) {
    setItems((current) =>
      current.map((item, itemIndex) =>
        item.kind === 'exercise' && itemIndex === index
          ? { ...item, prescription: { ...item.prescription, ...patch } }
          : item,
      ),
    )
  }

  function removeItem(index: number) {
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))
  }

  function move(index: number, direction: number) {
    setItems((current) => {
      const target = index + direction
      if (target < 0 || target >= current.length) return current
      const next = current.slice()
      const a = next[index]
      const b = next[target]
      if (!a || !b) return current
      next[index] = b
      next[target] = a
      return next
    })
  }

  async function save() {
    if (!repositories) return
    if (!name.trim() || items.length === 0) {
      setError(t('builder.errors'))
      return
    }
    const now = nowIso()
    const trimmed = name.trim()
    const preservedName =
      nameLocales && localize(nameLocales, locale) === trimmed
        ? nameLocales
        : { es: trimmed }
    const routine: CustomRoutine = {
      id: id ?? newId(),
      name: preservedName,
      items: normalizeItems(items),
      createdAt: createdAt ?? now,
      updatedAt: now,
      kind,
    }
    await repositories.routines.saveCustom(routine).catch(() => undefined)
    void navigate(`/routines/${routine.id}`)
  }

  if (!loaded) return <PageSkeleton />

  return (
    <section className="flex flex-col gap-4">
      <PageHeader
        title={editing ? t('builder.editTitle') : t('builder.title')}
        backTo="/routines"
      />

      <label className="flex flex-col gap-1 text-sm" htmlFor="routine-name">
        <span>{t('builder.name')}</span>
        <TextField
          id="routine-name"
          value={name}
          placeholder={t('builder.namePlaceholder')}
          onChange={(event) => setName(event.target.value)}
        />
      </label>

      <div className="flex flex-col gap-2">
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder={t('builder.searchPlaceholder')}
          label={t('builder.searchPlaceholder')}
        />

        <div className="flex items-center gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2 text-[13px] text-muted">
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
                  onClick={() => setFilters(EMPTY_BUILDER_FILTERS)}
                  className="shrink-0 underline decoration-border underline-offset-4"
                >
                  {t('exercises.filters.clear')}
                </button>
              </>
            ) : searching ? (
              <span className="truncate">
                {t('exercises.results', { count: filtered.length })}
              </span>
            ) : (
              <span className="truncate">{t('builder.searchHint')}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-border bg-surface px-4 text-[13.5px] font-medium"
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

        {filtering ? (
          results.length === 0 ? (
            <p className="py-2 text-sm text-muted">{t('builder.noResults')}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {results.map((exercise) => (
                <li key={exercise.id}>
                  <button
                    type="button"
                    onClick={() => addExercise(exercise.id)}
                    className="flex w-full items-center gap-3 rounded-2xl bg-surface p-3 text-left transition-transform active:scale-[0.99]"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">
                        {localize(exercise.name, locale)}
                      </span>
                      <span className="mt-0.5 block truncate text-[12.5px] text-muted">
                        {localize(exercise.summary, locale)}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-lg leading-none text-accent-foreground"
                    >
                      +
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )
        ) : null}

        {searching ? (
          <Button
            variant="secondary"
            size="sm"
            className="self-start"
            onPress={() => setCreating(true)}
          >
            {t('customExercises.createFromBuilder')}
          </Button>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">{t('builder.items')}</h2>
        {items.length === 0 ? (
          <p className="text-sm text-muted">{t('builder.emptyItems')}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {items.map((item, index) => (
              <li
                key={`${index}-${item.kind === 'exercise' ? item.exerciseId : 'label'}`}
                className="flex flex-col gap-3 rounded-2xl bg-surface p-3"
              >
                <div className="flex items-start gap-2">
                  <span className="min-w-0 flex-1 pt-1.5 text-[15px] font-medium">
                    {item.kind === 'exercise'
                      ? exerciseName(item.exerciseId)
                      : localize(item.label, locale)}
                  </span>
                  <span className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      aria-label={t('builder.moveUp')}
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-secondary text-sm text-muted disabled:opacity-40"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      aria-label={t('builder.moveDown')}
                      disabled={index === items.length - 1}
                      onClick={() => move(index, 1)}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-secondary text-sm text-muted disabled:opacity-40"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      aria-label={t('builder.remove')}
                      onClick={() => removeItem(index)}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-secondary text-sm text-danger"
                    >
                      ✕
                    </button>
                  </span>
                </div>

                {item.kind === 'exercise' ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex flex-col gap-1 text-xs text-muted">
                        <span>{t('builder.sets')}</span>
                        <NumberInput
                          min={1}
                          max={10}
                          value={item.prescription.sets}
                          onChange={(value) =>
                            patchItem(index, { sets: Math.max(1, value) })
                          }
                          className="tabular-nums"
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-xs text-muted">
                        <span>{t('builder.value')}</span>
                        <NumberInput
                          min={1}
                          value={item.prescription.value}
                          onChange={(value) =>
                            patchItem(index, { value: Math.max(1, value) })
                          }
                          className="tabular-nums"
                        />
                      </label>
                      <label className="col-span-2 flex flex-col gap-1 text-xs text-muted">
                        <span>{t('builder.unit')}</span>
                        <Select
                          value={item.prescription.unit}
                          onChange={(event) =>
                            patchItem(index, {
                              unit: event.target.value as PrescriptionUnit,
                            })
                          }
                        >
                          {UNITS.map((unit) => (
                            <option key={unit} value={unit}>
                              {t(`units.${unit}`)}
                            </option>
                          ))}
                        </Select>
                      </label>
                    </div>

                    <label className="flex min-h-11 items-center gap-2 rounded-field bg-surface-secondary px-3 text-sm">
                      <input
                        type="checkbox"
                        checked={item.prescription.perSide}
                        onChange={(event) =>
                          patchItem(index, { perSide: event.target.checked })
                        }
                        className="h-4 w-4"
                        style={{ accentColor: 'var(--accent)' }}
                      />
                      {t('builder.perSide')}
                    </label>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Card>
        <Card.Header>
          <SectionTitle>{t('builder.previewTitle')}</SectionTitle>
          <Card.Description>{t('builder.previewHint')}</Card.Description>
        </Card.Header>
        <Card.Content>
          {items.length === 0 ? (
            <p className="text-sm text-muted">{t('builder.emptyItems')}</p>
          ) : (
            <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm">
              {items.map((item, index) => {
                const label =
                  item.kind === 'exercise'
                    ? exerciseName(item.exerciseId)
                    : localize(item.label, locale)
                return (
                  <li key={`${index}-preview`}>
                    <span>{label}</span>
                    {item.prescription ? (
                      <span className="text-muted">
                        {' · '}
                        {formatPrescription(item.prescription, t)}
                      </span>
                    ) : null}
                  </li>
                )
              })}
            </ol>
          )}
        </Card.Content>
      </Card>

      {items.length > 0 ? (
        <p className="text-sm text-muted">
          {t('builder.estimated', {
            count: estimateRoutineMinutes(items, restSeconds),
          })}
        </p>
      ) : null}
      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <div className="flex gap-2">
        <Button variant="primary" onPress={() => void save()}>
          {t('builder.save')}
        </Button>
        <Button variant="tertiary" onPress={() => void navigate('/routines')}>
          {t('builder.cancel')}
        </Button>
      </div>

      <BuilderFilterDrawer
        isOpen={filtersOpen}
        onOpenChange={setFiltersOpen}
        filters={filters}
        onChange={setFilters}
        onClear={() => setFilters(EMPTY_BUILDER_FILTERS)}
        resultCount={filtered.length}
      />

      <CustomExerciseDialog
        isOpen={creating}
        onClose={() => setCreating(false)}
        onCreated={(exercise) => {
          setItems((current) => [
            ...current,
            {
              kind: 'exercise',
              exerciseId: exercise.id,
              prescription: routinePrescription(exercise.defaultPrescription),
            },
          ])
        }}
      />
    </section>
  )
}
