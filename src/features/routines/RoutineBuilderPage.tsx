import { Button, Card } from '@heroui/react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { NumberInput } from '@/components/ui/NumberInput'
import { PageHeader } from '@/components/ui/PageHeader'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { Select } from '@/components/ui/Select'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { routines } from '@/content'
import { CustomExerciseDialog } from '@/features/exercises/CustomExerciseDialog'
import type { Prescription, PrescriptionUnit } from '@/domain/exercise/types'
import type { CustomRoutine } from '@/domain/profile/types'
import { estimateRoutineMinutes } from '@/domain/routine/duration'
import type { RoutineItem, RoutineKind } from '@/domain/routine/types'
import type { BodyRegion, Equipment, Method } from '@/domain/shared/taxonomy'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { customRoutineFromTemplate } from './adaptTemplate'
import { newId } from '@/lib/id'
import { formatPrescription } from '@/lib/prescription'
import { nowIso } from '@/lib/time'

const UNITS: PrescriptionUnit[] = ['reps', 'seconds', 'breaths', 'meters']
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

export function RoutineBuilderPage() {
  const { id } = useParams<{ id: string }>()
  const editing = Boolean(id)
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const repositories = useRepositoriesOrNull()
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
  const [items, setItems] = useState<RoutineItem[]>(adapted?.items ?? [])
  const [kind, setKind] = useState<RoutineKind | undefined>(adapted?.kind)
  const [createdAt, setCreatedAt] = useState<string | undefined>(undefined)
  const [query, setQuery] = useState('')
  const [filterRegion, setFilterRegion] = useState<BodyRegion | 'all'>('all')
  const [filterEquipment, setFilterEquipment] = useState<Equipment | 'all'>(
    'all',
  )
  const [filterMethod, setFilterMethod] = useState<Method | 'all'>('all')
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
          setItems(existing.items)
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

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return exercises
      .filter((exercise) => {
        if (
          filterRegion !== 'all' &&
          !exercise.regions.includes(filterRegion)
        ) {
          return false
        }
        if (
          filterEquipment !== 'all' &&
          !exercise.equipment.includes(filterEquipment)
        ) {
          return false
        }
        if (
          filterMethod !== 'all' &&
          !exercise.methods.includes(filterMethod)
        ) {
          return false
        }
        return (
          !q ||
          localize(exercise.name, locale).toLowerCase().includes(q) ||
          exercise.aliases.some((alias) => alias.toLowerCase().includes(q))
        )
      })
      .slice(0, 8)
  }, [exercises, query, locale, filterRegion, filterEquipment, filterMethod])

  const filtering =
    Boolean(query.trim()) ||
    filterRegion !== 'all' ||
    filterEquipment !== 'all' ||
    filterMethod !== 'all'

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
        prescription: exercise.defaultPrescription,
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
      items,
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
        <input
          id="routine-name"
          value={name}
          placeholder={t('builder.namePlaceholder')}
          onChange={(event) => setName(event.target.value)}
          className="rounded-md border border-field-border bg-surface px-3 py-2 text-foreground"
        />
      </label>

      <div className="flex flex-col gap-2">
        <input
          type="search"
          value={query}
          placeholder={t('builder.searchPlaceholder')}
          aria-label={t('builder.searchPlaceholder')}
          onChange={(event) => setQuery(event.target.value)}
          className="rounded-md border border-field-border bg-surface px-3 py-2 text-foreground"
        />
        <Button variant="secondary" size="sm" onPress={() => setCreating(true)}>
          {t('customExercises.createFromBuilder')}
        </Button>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Select
            aria-label={t('exercises.filters.region')}
            value={filterRegion}
            onChange={(event) =>
              setFilterRegion(event.target.value as BodyRegion | 'all')
            }
          >
            <option value="all">{t('exercises.filters.allRegions')}</option>
            {REGIONS.map((region) => (
              <option key={region} value={region}>
                {t(`enums.regions.${region}`)}
              </option>
            ))}
          </Select>
          <Select
            aria-label={t('exercises.filters.equipment')}
            value={filterEquipment}
            onChange={(event) =>
              setFilterEquipment(event.target.value as Equipment | 'all')
            }
          >
            <option value="all">{t('exercises.filters.allEquipment')}</option>
            {EQUIPMENT.map((equipment) => (
              <option key={equipment} value={equipment}>
                {t(`enums.equipment.${equipment}`)}
              </option>
            ))}
          </Select>
          <Select
            aria-label={t('exercises.filters.method')}
            value={filterMethod}
            onChange={(event) =>
              setFilterMethod(event.target.value as Method | 'all')
            }
          >
            <option value="all">{t('exercises.filters.allMethods')}</option>
            {METHODS.map((method) => (
              <option key={method} value={method}>
                {t(`enums.methods.${method}`)}
              </option>
            ))}
          </Select>
        </div>
        {filtering ? (
          results.length === 0 ? (
            <p className="text-sm text-muted">{t('builder.noResults')}</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {results.map((exercise) => (
                <li key={exercise.id}>
                  <button
                    type="button"
                    onClick={() => addExercise(exercise.id)}
                    className="w-full rounded border border-border px-3 py-2 text-left text-sm"
                  >
                    + {localize(exercise.name, locale)}
                  </button>
                </li>
              ))}
            </ul>
          )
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
                className="flex flex-col gap-2 rounded border border-border p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm">
                    {item.kind === 'exercise'
                      ? exerciseName(item.exerciseId)
                      : localize(item.label, locale)}
                  </span>
                  <span className="flex gap-1">
                    <button
                      type="button"
                      aria-label={t('builder.moveUp')}
                      onClick={() => move(index, -1)}
                      className="rounded border border-field-border px-2 py-0.5 text-xs"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      aria-label={t('builder.moveDown')}
                      onClick={() => move(index, 1)}
                      className="rounded border border-field-border px-2 py-0.5 text-xs"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      aria-label={t('builder.remove')}
                      onClick={() => removeItem(index)}
                      className="rounded border border-field-border px-2 py-0.5 text-xs"
                    >
                      ✕
                    </button>
                  </span>
                </div>

                {item.kind === 'exercise' ? (
                  <div className="flex flex-wrap items-end gap-3 text-xs">
                    <label className="flex flex-col gap-1">
                      <span>{t('builder.sets')}</span>
                      <NumberInput
                        min={1}
                        max={10}
                        value={item.prescription.sets}
                        onChange={(value) =>
                          patchItem(index, {
                            sets: Math.max(1, value),
                          })
                        }
                        className="w-16 rounded border border-field-border bg-surface px-2 py-1 text-foreground"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span>{t('builder.value')}</span>
                      <NumberInput
                        min={1}
                        value={item.prescription.value}
                        onChange={(value) =>
                          patchItem(index, {
                            value: Math.max(1, value),
                          })
                        }
                        className="w-20 rounded border border-field-border bg-surface px-2 py-1 text-foreground"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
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
                    <label className="flex flex-col gap-1">
                      <span>{t('builder.rest')}</span>
                      <NumberInput
                        min={0}
                        max={120}
                        value={item.prescription.restSeconds ?? 0}
                        onChange={(value) =>
                          patchItem(index, {
                            restSeconds: Math.max(0, value),
                          })
                        }
                        className="w-20 rounded border border-field-border bg-surface px-2 py-1 text-foreground"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span>{t('builder.tempo')}</span>
                      <input
                        value={item.prescription.tempo ?? ''}
                        onChange={(event) =>
                          patchItem(index, {
                            tempo: event.target.value || undefined,
                          })
                        }
                        className="w-24 rounded border border-field-border bg-surface px-2 py-1 text-foreground"
                      />
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={item.prescription.perSide}
                        onChange={(event) =>
                          patchItem(index, { perSide: event.target.checked })
                        }
                        style={{ accentColor: 'var(--accent)' }}
                      />
                      <span>{t('builder.perSide')}</span>
                    </label>
                  </div>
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

      <p className="text-sm text-muted">
        {t('builder.estimated', {
          count: estimateRoutineMinutes(items),
        })}
      </p>
      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <div className="flex gap-2">
        <Button variant="primary" onPress={() => void save()}>
          {t('builder.save')}
        </Button>
        <Button variant="tertiary" onPress={() => void navigate('/routines')}>
          {t('builder.cancel')}
        </Button>
      </div>

      <CustomExerciseDialog
        isOpen={creating}
        onClose={() => setCreating(false)}
        onCreated={(exercise) => {
          setItems((current) => [
            ...current,
            {
              kind: 'exercise',
              exerciseId: exercise.id,
              prescription: exercise.defaultPrescription,
            },
          ])
        }}
      />
    </section>
  )
}
