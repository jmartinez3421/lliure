import { Button } from '@heroui/react'
import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams, Link } from 'react-router'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { LanguageProgress, LanguageTabs } from '@/components/ui/LanguageTabs'
import { NumberInput } from '@/components/ui/NumberInput'
import { PageHeader } from '@/components/ui/PageHeader'
import { Select } from '@/components/ui/Select'
import { PageSkeleton } from '@/components/ui/Skeleton'
import {
  buildCustomExercise,
  draftFromCustomExercise,
  isLocaleComplete,
  validateCustomExerciseDraft,
  type CustomExercise,
  type CustomExerciseDraft,
  type CustomExerciseIssue,
} from '@/domain/exercise/custom'
import { prescriptionWithMode } from '@/domain/exercise/prescription'
import type { Exercise, PrescriptionMode } from '@/domain/exercise/types'
import {
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from '@/domain/shared/locales'
import type {
  BodyRegion,
  Equipment,
  Goal,
  Method,
} from '@/domain/shared/taxonomy'
import { newId } from '@/lib/id'
import { nowIso } from '@/lib/time'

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

const GOALS: Goal[] = [
  'ankle-dorsiflexion',
  'hip-rotation',
  'adductor-length',
  'thoracic-extension',
  'thoracic-rotation',
  'shoulder-flexion',
  'shoulder-external-rotation',
  'scapular-control',
  'wrist-extension',
  'neck-control',
  'knee-control',
  'end-range-strength',
  'recovery',
  'general-mobility',
]

const MODES: PrescriptionMode[] = ['reps', 'duration', 'breaths', 'distance']
const IMPACTS: NonNullable<Exercise['impact']>[] = [
  'none',
  'low',
  'moderate',
  'high',
]
const COMPLEXITIES: NonNullable<Exercise['complexity']>[] = [1, 2, 3, 4, 5]

function createDraft(stopSignal: string): CustomExerciseDraft {
  return {
    name: { es: '' },
    summary: { es: '' },
    instructions: { es: [] },
    cues: { es: [] },
    commonMistakes: { es: [] },
    stopSignals: { es: [stopSignal] },
    regions: [],
    methods: [],
    equipment: ['none'],
    goals: [],
    defaultPrescription: {
      mode: 'duration',
      sets: 2,
      value: 30,
      unit: 'seconds',
      perSide: false,
      restSeconds: 15,
    },
    unilateral: false,
  }
}

function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value]
}

function parseList(value: string): string[] {
  return value
    .split('\n')
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
}

function ListField({
  id,
  label,
  value,
  help,
  error,
  onChange,
}: {
  id: string
  label: string
  value: string[]
  help: string
  error?: string
  onChange: (items: string[]) => void
}) {
  const [text, setText] = useState(value.join('\n'))

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <textarea
        id={id}
        aria-label={label}
        value={text}
        rows={3}
        onChange={(event) => {
          setText(event.target.value)
          onChange(parseList(event.target.value))
        }}
        className="rounded-md border border-field-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      />
      <p className="text-xs text-muted">{help}</p>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  )
}

export type CustomExerciseFormProps = {
  initial?: CustomExercise
  onSubmit: (draft: CustomExerciseDraft) => Promise<void> | void
  onCancel?: () => void
  submitLabel?: string
}

/** Formulario editorial compartido por la página y el diálogo del constructor. */
export function CustomExerciseForm({
  initial,
  onSubmit,
  onCancel,
  submitLabel,
}: CustomExerciseFormProps) {
  const { t } = useTranslation()
  const [selectedLocale, setSelectedLocale] = useState<SupportedLocale>('es')
  const [draft, setDraft] = useState<CustomExerciseDraft>(() =>
    initial
      ? draftFromCustomExercise(initial)
      : createDraft(t('customExercises.stopSignalsDefault')),
  )
  const [issues, setIssues] = useState<CustomExerciseIssue[]>([])

  const complete = SUPPORTED_LOCALES.filter((locale) =>
    isLocaleComplete(draft, locale),
  ).length
  const hasError = issues.length > 0

  function setName(locale: SupportedLocale, value: string) {
    setDraft((current) => ({
      ...current,
      name: { ...current.name, [locale]: value },
    }))
  }

  function setSummary(locale: SupportedLocale, value: string) {
    setDraft((current) => ({
      ...current,
      summary: { ...current.summary, [locale]: value },
    }))
  }

  function setList(
    field: 'instructions' | 'cues' | 'commonMistakes' | 'stopSignals',
    locale: SupportedLocale,
    items: string[],
  ) {
    setDraft((current) => ({
      ...current,
      [field]: { ...current[field], [locale]: items },
    }))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = validateCustomExerciseDraft(draft)
    setIssues(found)
    if (found.length > 0) {
      const contentMissing = found.some(
        (issue) =>
          issue === 'name' ||
          issue === 'summary' ||
          issue === 'instructions' ||
          issue === 'stopSignals',
      )
      if (contentMissing) setSelectedLocale('es')
      return
    }
    void onSubmit(draft)
  }

  const required = t('customExercises.required')

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <div
        role="note"
        className="rounded-lg bg-accent-soft p-3 text-sm text-accent"
      >
        {t('customExercises.warning')}
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-medium">
            {t('customExercises.description')}
          </h2>
          <LanguageProgress completed={complete} total={3} />
        </div>
        <LanguageTabs
          selectedKey={selectedLocale}
          onSelectionChange={setSelectedLocale}
          getComplete={(locale) => isLocaleComplete(draft, locale)}
          hasError={hasError}
          ariaLabel={t('customExercises.description')}
          renderPanel={(locale) => {
            const code = locale.toUpperCase()
            return (
              <div className="flex flex-col gap-3 pt-3">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor={`${locale}-name`}
                    className="text-sm font-medium"
                  >
                    {t('customExercises.name')}
                  </label>
                  <input
                    id={`${locale}-name`}
                    aria-label={`${t('customExercises.name')} ${code}`}
                    value={draft.name[locale] ?? ''}
                    onChange={(event) => setName(locale, event.target.value)}
                    className="rounded-md border border-field-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  />
                  {locale === 'es' && issues.includes('name') ? (
                    <p className="text-xs text-danger">{required}</p>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor={`${locale}-summary`}
                    className="text-sm font-medium"
                  >
                    {t('customExercises.summary')}
                  </label>
                  <textarea
                    id={`${locale}-summary`}
                    aria-label={`${t('customExercises.summary')} ${code}`}
                    value={draft.summary[locale] ?? ''}
                    rows={2}
                    onChange={(event) => setSummary(locale, event.target.value)}
                    className="rounded-md border border-field-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  />
                  {locale === 'es' && issues.includes('summary') ? (
                    <p className="text-xs text-danger">{required}</p>
                  ) : null}
                </div>

                <ListField
                  id={`${locale}-instructions`}
                  label={`${t('exercises.detail.instructions')} ${code}`}
                  value={draft.instructions[locale] ?? []}
                  help={t('customExercises.instructionsHelp')}
                  error={
                    locale === 'es' && issues.includes('instructions')
                      ? required
                      : undefined
                  }
                  onChange={(items) => setList('instructions', locale, items)}
                />
                <ListField
                  id={`${locale}-cues`}
                  label={`${t('exercises.detail.cues')} ${code}`}
                  value={draft.cues[locale] ?? []}
                  help={t('customExercises.instructionsHelp')}
                  onChange={(items) => setList('cues', locale, items)}
                />
                <ListField
                  id={`${locale}-mistakes`}
                  label={`${t('exercises.detail.mistakes')} ${code}`}
                  value={draft.commonMistakes[locale] ?? []}
                  help={t('customExercises.instructionsHelp')}
                  onChange={(items) => setList('commonMistakes', locale, items)}
                />
                <ListField
                  id={`${locale}-stop`}
                  label={`${t('exercises.detail.stopSignals')} ${code}`}
                  value={draft.stopSignals[locale] ?? []}
                  help={t('customExercises.stopSignalsHelp')}
                  error={
                    locale === 'es' && issues.includes('stopSignals')
                      ? required
                      : undefined
                  }
                  onChange={(items) => setList('stopSignals', locale, items)}
                />
              </div>
            )
          }}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">
          {t('customExercises.classification')}
        </h2>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium">
            {t('customExercises.regions')}
          </legend>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {REGIONS.map((region) => (
              <label
                key={region}
                className="flex min-h-11 items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={draft.regions.includes(region)}
                  onChange={() =>
                    setDraft((current) => ({
                      ...current,
                      regions: toggle(current.regions, region),
                    }))
                  }
                  style={{ accentColor: 'var(--accent)' }}
                />
                <span>{t(`enums.regions.${region}`)}</span>
              </label>
            ))}
          </div>
          {issues.includes('regions') ? (
            <p className="text-xs text-danger">
              {t('customExercises.chooseRegion')}
            </p>
          ) : null}
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium">
            {t('customExercises.methods')}
          </legend>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {METHODS.map((method) => (
              <label
                key={method}
                className="flex min-h-11 items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={draft.methods.includes(method)}
                  onChange={() =>
                    setDraft((current) => ({
                      ...current,
                      methods: toggle(current.methods, method),
                    }))
                  }
                  style={{ accentColor: 'var(--accent)' }}
                />
                <span>{t(`enums.methods.${method}`)}</span>
              </label>
            ))}
          </div>
          {issues.includes('methods') ? (
            <p className="text-xs text-danger">
              {t('customExercises.chooseMethod')}
            </p>
          ) : null}
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium">
            {t('customExercises.equipment')}
          </legend>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {EQUIPMENT.map((equipment) => (
              <label
                key={equipment}
                className="flex min-h-11 items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={draft.equipment.includes(equipment)}
                  onChange={() =>
                    setDraft((current) => ({
                      ...current,
                      equipment: toggle(current.equipment, equipment),
                    }))
                  }
                  style={{ accentColor: 'var(--accent)' }}
                />
                <span>{t(`enums.equipment.${equipment}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium">
            {t('customExercises.goals')}
          </legend>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {GOALS.map((goal) => (
              <label
                key={goal}
                className="flex min-h-11 items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={draft.goals.includes(goal)}
                  onChange={() =>
                    setDraft((current) => ({
                      ...current,
                      goals: toggle(current.goals, goal),
                    }))
                  }
                  style={{ accentColor: 'var(--accent)' }}
                />
                <span>{t(`enums.goals.${goal}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">
          {t('exercises.detail.prescription')}
        </h2>
        <div className="flex flex-wrap items-end gap-3 text-sm">
          <label className="flex min-w-32 flex-col gap-1">
            <span>{t('customExercises.mode')}</span>
            <Select
              value={draft.defaultPrescription.mode}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  defaultPrescription: prescriptionWithMode(
                    current.defaultPrescription,
                    event.target.value as PrescriptionMode,
                  ),
                }))
              }
            >
              {MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {t(`customExercises.modes.${mode}`)}
                </option>
              ))}
            </Select>
          </label>
          <label className="flex w-20 flex-col gap-1">
            <span>{t('builder.sets')}</span>
            <NumberInput
              min={1}
              max={10}
              value={draft.defaultPrescription.sets}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  defaultPrescription: {
                    ...current.defaultPrescription,
                    sets: Math.max(1, value),
                  },
                }))
              }
              className="w-full rounded-md border border-field-border bg-surface px-2 py-2 text-foreground"
            />
          </label>
          <label className="flex w-24 flex-col gap-1">
            <span>{t('builder.value')}</span>
            <NumberInput
              min={1}
              value={draft.defaultPrescription.value}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  defaultPrescription: {
                    ...current.defaultPrescription,
                    value: Math.max(1, value),
                  },
                }))
              }
              className="w-full rounded-md border border-field-border bg-surface px-2 py-2 text-foreground"
            />
          </label>
          <label className="flex w-24 flex-col gap-1">
            <span>{t('builder.rest')}</span>
            <NumberInput
              min={0}
              max={120}
              value={draft.defaultPrescription.restSeconds ?? 0}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  defaultPrescription: {
                    ...current.defaultPrescription,
                    restSeconds: Math.max(0, value),
                  },
                }))
              }
              className="w-full rounded-md border border-field-border bg-surface px-2 py-2 text-foreground"
            />
          </label>
          <label className="flex min-w-24 flex-col gap-1">
            <span>{t('builder.tempo')}</span>
            <input
              value={draft.defaultPrescription.tempo ?? ''}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  defaultPrescription: {
                    ...current.defaultPrescription,
                    tempo: event.target.value || undefined,
                  },
                }))
              }
              className="rounded-md border border-field-border bg-surface px-2 py-2 text-foreground"
            />
          </label>
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={draft.defaultPrescription.perSide}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  defaultPrescription: {
                    ...current.defaultPrescription,
                    perSide: event.target.checked,
                  },
                }))
              }
              style={{ accentColor: 'var(--accent)' }}
            />
            <span>{t('builder.perSide')}</span>
          </label>
        </div>
        {issues.includes('prescription') ? (
          <p className="text-xs text-danger">{required}</p>
        ) : null}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">{t('customExercises.extra')}</h2>
        <div className="flex flex-wrap items-end gap-3 text-sm">
          <label className="flex min-w-32 flex-col gap-1">
            <span>{t('customExercises.impact')}</span>
            <Select
              value={draft.impact ?? ''}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  impact: event.target.value
                    ? (event.target.value as NonNullable<Exercise['impact']>)
                    : undefined,
                }))
              }
            >
              <option value="" />
              {IMPACTS.map((impact) => (
                <option key={impact} value={impact}>
                  {t(`enums.impacts.${impact}`)}
                </option>
              ))}
            </Select>
          </label>
          <label className="flex w-24 flex-col gap-1">
            <span>{t('customExercises.complexity')}</span>
            <Select
              value={draft.complexity ? String(draft.complexity) : ''}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  complexity: event.target.value
                    ? (Number(event.target.value) as NonNullable<
                        Exercise['complexity']
                      >)
                    : undefined,
                }))
              }
            >
              <option value="" />
              {COMPLEXITIES.map((complexity) => (
                <option key={complexity} value={complexity}>
                  {complexity}
                </option>
              ))}
            </Select>
          </label>
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={draft.unilateral}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  unilateral: event.target.checked,
                }))
              }
              style={{ accentColor: 'var(--accent)' }}
            />
            <span>{t('customExercises.unilateral')}</span>
          </label>
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        <Button variant="primary" type="submit">
          {submitLabel ?? t('customExercises.save')}
        </Button>
        {onCancel ? (
          <Button variant="tertiary" onPress={onCancel}>
            {t('builder.cancel')}
          </Button>
        ) : null}
      </div>
    </form>
  )
}

export function CustomExerciseEditorPage() {
  const { slug } = useParams<{ slug?: string }>()
  const { t } = useTranslation()
  const repositories = useRepositoriesOrNull()
  const catalog = useExerciseCatalog()
  const navigate = useNavigate()
  const [initial, setInitial] = useState<CustomExercise | undefined>(undefined)
  const [lookupDone, setLookupDone] = useState(!slug)
  const [missing, setMissing] = useState(false)

  // Carga tolerante del ejercicio a editar.
  useEffect(() => {
    if (!slug || !repositories) return
    let active = true
    repositories.exercises
      .getCustomById(slug)
      .then((found) => {
        if (!active) return
        if (found) setInitial(found)
        else setMissing(true)
      })
      .catch(() => {
        if (active) setMissing(true)
      })
      .finally(() => {
        if (active) setLookupDone(true)
      })
    return () => {
      active = false
    }
  }, [slug, repositories])

  if (slug && !repositories) {
    return (
      <div className="flex flex-col gap-2 p-4">
        <p className="text-sm text-muted">{t('customExercises.notFound')}</p>
        <Link to="/exercises" className="text-accent underline">
          {t('pages.exercises.title')}
        </Link>
      </div>
    )
  }

  if (slug && !lookupDone) return <PageSkeleton />

  if (slug && missing) {
    return (
      <div className="flex flex-col gap-2 p-4">
        <p className="text-sm text-muted">{t('customExercises.notFound')}</p>
        <Link to="/exercises" className="text-accent underline">
          {t('pages.exercises.title')}
        </Link>
      </div>
    )
  }

  async function save(draft: CustomExerciseDraft) {
    const id = initial?.id ?? `custom-${newId()}`
    const createdAt = initial?.createdAt ?? nowIso()
    const exercise = buildCustomExercise(draft, {
      id,
      createdAt,
      updatedAt: nowIso(),
    })
    await repositories?.exercises.saveCustom(exercise)
    await catalog.reload()
    void navigate('/exercises')
  }

  return (
    <section className="flex flex-col gap-4">
      <PageHeader
        title={
          initial
            ? t('customExercises.editTitle')
            : t('customExercises.newTitle')
        }
        backTo="/exercises"
      />
      <CustomExerciseForm
        initial={initial}
        onSubmit={save}
        onCancel={() => void navigate('/exercises')}
      />
    </section>
  )
}
