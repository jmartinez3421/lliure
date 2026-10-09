import { Button } from '@heroui/react'
import { motion } from 'framer-motion'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { pageVariants } from '@/components/motion/variants'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'
import { NumberInput } from '@/components/ui/NumberInput'
import { Select } from '@/components/ui/Select'
import { SET_REST_OPTIONS } from '@/domain/profile/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import type { BodyRegion, Equipment, Goal } from '@/domain/shared/taxonomy'
import {
  getSport,
  sportCatalog,
  type SportFamily,
  type SportProfile,
} from '@/domain/sports'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { useAnalytics } from '@/hooks/useAnalytics'
import {
  buildInitialPlan,
  buildProfile,
  buildSettings,
  createDraft,
  draftFromProfile,
  isStepValid,
  MAX_SESSION_MINUTES,
  MIN_SESSION_MINUTES,
  newId,
  ONBOARDING_STEPS,
  planReasons,
  setSportDetail,
  setSportEnabled,
  WEEKDAYS,
  weekStartOf,
  type OnboardingDraft,
} from './model'

const SPORTS: SportProfile[] = sportCatalog.sports

const FAMILY_ORDER: SportFamily[] = [
  'strength',
  'endurance',
  'mountain',
  'team',
  'racket',
  'combat',
  'precision',
  'climbing',
  'gymnastics',
  'water',
  'snow',
  'general',
]

function sportsByFamily(): [SportFamily, SportProfile[]][] {
  return FAMILY_ORDER.map((family) => [
    family,
    SPORTS.filter((sport) => sport.family === family),
  ]).filter(([, list]) => list.length > 0) as [SportFamily, SportProfile[]][]
}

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

function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min
  return Math.min(Math.max(value, min), max)
}

function toggleIn<T>(list: T[], value: T, enabled: boolean): T[] {
  if (enabled) {
    return list.includes(value) ? list : [...list, value]
  }
  return list.filter((item) => item !== value)
}

type CheckRowProps = {
  id: string
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  children?: ReactNode
}

function CheckRow({ id, label, checked, onChange, children }: CheckRowProps) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-border p-3">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-5 w-5 shrink-0"
        style={{ accentColor: 'var(--accent)' }}
      />
      <label htmlFor={id} className="flex-1 text-sm">
        {label}
      </label>
      {children}
    </div>
  )
}

type DayToggleProps = {
  day: string
  label: string
  selected: boolean
  disabled?: boolean
  onToggle: (selected: boolean) => void
}

function DayToggle({
  day,
  label,
  selected,
  disabled,
  onToggle,
}: DayToggleProps) {
  return (
    <button
      type="button"
      id={day}
      aria-pressed={selected}
      disabled={disabled}
      onClick={() => onToggle(!selected)}
      className={[
        'min-h-11 rounded-md border px-3 text-sm transition-colors disabled:opacity-40',
        selected
          ? 'border-accent bg-accent-soft text-accent'
          : 'border-field-border text-muted',
      ].join(' ')}
    >
      {label}
    </button>
  )
}

function SectionHeader({ title, help }: { title: string; help: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="text-sm text-muted">{help}</p>
    </div>
  )
}

export function OnboardingPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const repositories = useRepositoriesOrNull()
  const track = useAnalytics()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale

  const [draft, setDraft] = useState<OnboardingDraft>(() => createDraft(locale))
  const [stepIndex, setStepIndex] = useState(0)
  const [saving, setSaving] = useState(false)
  const [sportQuery, setSportQuery] = useState('')

  useEffect(() => {
    if (!repositories) return
    let active = true
    void repositories.profile
      .get()
      .then((profile) => {
        if (active && profile) setDraft(draftFromProfile(profile))
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [repositories])

  const step = ONBOARDING_STEPS[stepIndex] ?? 'welcome'
  const canContinue = isStepValid(draft, step)
  const isFirst = stepIndex === 0
  const isLast = stepIndex === ONBOARDING_STEPS.length - 1

  const previewPlan = useMemo(
    () => buildInitialPlan(buildProfile(draft, 'preview', ''), 'preview'),
    [draft],
  )

  function update(partial: Partial<OnboardingDraft>) {
    setDraft((current) => ({ ...current, ...partial }))
  }

  async function finish() {
    setSaving(true)
    const now = new Date()
    const profile = buildProfile(draft, newId(), now.toISOString())
    const plan = buildInitialPlan(profile, weekStartOf(now))
    const settings = buildSettings(draft)

    if (repositories) {
      await repositories.profile.save(profile)
      await repositories.profile.saveWeeklyPlan(plan)
      await repositories.settings.save(settings)
    }

    const families = [
      ...new Set(
        draft.sports
          .map((sport) => getSport(sportCatalog, sport)?.family)
          .filter((family): family is SportFamily => Boolean(family)),
      ),
    ]
    track({
      name: 'onboarding_completed',
      sports: draft.sports.length,
      families,
    })

    setSaving(false)
    void navigate('/today')
  }

  function renderStep() {
    switch (step) {
      case 'welcome':
        return (
          <div className="flex flex-col gap-3">
            <SectionHeader
              title={t('onboarding.welcome.title')}
              help={t('onboarding.welcome.body')}
            />
            <p className="text-xs text-muted">{t('app.disclaimer')}</p>
            <CheckRow
              id="accept-purpose"
              label={t('onboarding.welcome.accept')}
              checked={draft.purposeAccepted}
              onChange={(checked) => update({ purposeAccepted: checked })}
            />
          </div>
        )

      case 'sports': {
        const query = sportQuery.trim().toLowerCase()
        const families = sportsByFamily()
          .map(
            ([family, list]) =>
              [
                family,
                query
                  ? list.filter(
                      (sport) =>
                        t(sport.nameKey).toLowerCase().includes(query) ||
                        sport.id.includes(query),
                    )
                  : list,
              ] as [SportFamily, SportProfile[]],
          )
          .filter(([, list]) => list.length > 0)
        return (
          <div className="flex flex-col gap-3">
            <SectionHeader
              title={t('onboarding.sports.title')}
              help={t('onboarding.sports.help')}
            />
            <input
              type="search"
              value={sportQuery}
              onChange={(event) => setSportQuery(event.target.value)}
              placeholder={t('onboarding.sports.search')}
              aria-label={t('onboarding.sports.search')}
              className="rounded border border-field-border bg-surface px-3 py-2 text-sm text-foreground"
            />
            {families.map(([family, list]) => (
              <div key={family} className="flex flex-col gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {t(`sports.families.${family}.name`)}
                </h3>
                {list.map((sport) => {
                  const selected = draft.sports.includes(sport.id)
                  const frequency = draft.weeklySessions[sport.id] ?? 0
                  const detail = draft.sportDetails[sport.id] ?? {
                    priority: 'secondary' as const,
                    level: 'intermediate' as const,
                  }
                  const sideRelevant =
                    sport.family === 'racket' || sport.family === 'combat'
                  return (
                    <div key={sport.id} className="flex flex-col gap-2">
                      <CheckRow
                        id={`sport-${sport.id}`}
                        label={t(sport.nameKey)}
                        checked={selected}
                        onChange={(checked) =>
                          setDraft((current) =>
                            setSportEnabled(current, sport.id, checked),
                          )
                        }
                      >
                        {selected ? (
                          <span className="flex items-center gap-2 text-muted">
                            <button
                              type="button"
                              aria-label={`${t('onboarding.decrease')} ${t(sport.nameKey)}`}
                              onClick={() =>
                                setDraft((current) => ({
                                  ...current,
                                  weeklySessions: {
                                    ...current.weeklySessions,
                                    [sport.id]: Math.max(
                                      1,
                                      (current.weeklySessions[sport.id] ?? 0) -
                                        1,
                                    ),
                                  },
                                }))
                              }
                              className="h-10 w-10 rounded-full border border-field-border text-lg leading-none text-foreground"
                            >
                              −
                            </button>
                            <span className="w-20 text-center text-sm tabular-nums text-foreground">
                              {t('onboarding.perWeek', { count: frequency })}
                            </span>
                            <button
                              type="button"
                              aria-label={`${t('onboarding.increase')} ${t(sport.nameKey)}`}
                              onClick={() =>
                                setDraft((current) => ({
                                  ...current,
                                  weeklySessions: {
                                    ...current.weeklySessions,
                                    [sport.id]:
                                      (current.weeklySessions[sport.id] ?? 0) +
                                      1,
                                  },
                                }))
                              }
                              className="h-10 w-10 rounded-full border border-field-border text-lg leading-none text-foreground"
                            >
                              +
                            </button>
                          </span>
                        ) : null}
                      </CheckRow>

                      {selected ? (
                        <div className="ml-8 flex flex-col gap-2 rounded-md border border-border p-3 text-xs">
                          <label
                            className="flex items-center justify-between gap-3"
                            htmlFor={`priority-${sport.id}`}
                          >
                            <span className="text-muted">
                              {t('onboarding.sports.priority')}
                            </span>
                            <Select
                              id={`priority-${sport.id}`}
                              value={detail.priority}
                              onChange={(event) =>
                                setDraft((current) =>
                                  setSportDetail(current, sport.id, {
                                    priority: event.target
                                      .value as typeof detail.priority,
                                  }),
                                )
                              }
                            >
                              <option value="primary">
                                {t('enums.priorities.primary')}
                              </option>
                              <option value="secondary">
                                {t('enums.priorities.secondary')}
                              </option>
                            </Select>
                          </label>
                          <label
                            className="flex items-center justify-between gap-3"
                            htmlFor={`level-${sport.id}`}
                          >
                            <span className="text-muted">
                              {t('onboarding.sports.level')}
                            </span>
                            <Select
                              id={`level-${sport.id}`}
                              value={detail.level}
                              onChange={(event) =>
                                setDraft((current) =>
                                  setSportDetail(current, sport.id, {
                                    level: event.target
                                      .value as typeof detail.level,
                                  }),
                                )
                              }
                            >
                              <option value="beginner">
                                {t('enums.levels.beginner')}
                              </option>
                              <option value="intermediate">
                                {t('enums.levels.intermediate')}
                              </option>
                              <option value="advanced">
                                {t('enums.levels.advanced')}
                              </option>
                            </Select>
                          </label>
                          <label
                            className="flex items-center justify-between gap-3"
                            htmlFor={`season-${sport.id}`}
                          >
                            <span className="text-muted">
                              {t('onboarding.sports.season')}
                            </span>
                            <Select
                              id={`season-${sport.id}`}
                              value={detail.seasonPhase ?? ''}
                              onChange={(event) =>
                                setDraft((current) =>
                                  setSportDetail(current, sport.id, {
                                    seasonPhase: event.target.value
                                      ? (event.target.value as NonNullable<
                                          typeof detail.seasonPhase
                                        >)
                                      : undefined,
                                  }),
                                )
                              }
                            >
                              <option value="">
                                {t('onboarding.sports.seasonNone')}
                              </option>
                              <option value="off">
                                {t('enums.seasonPhases.off')}
                              </option>
                              <option value="pre-season">
                                {t('enums.seasonPhases.pre-season')}
                              </option>
                              <option value="in-season">
                                {t('enums.seasonPhases.in-season')}
                              </option>
                              <option value="recovery">
                                {t('enums.seasonPhases.recovery')}
                              </option>
                            </Select>
                          </label>
                          {sideRelevant ? (
                            <label
                              className="flex items-center justify-between gap-3"
                              htmlFor={`side-${sport.id}`}
                            >
                              <span className="text-muted">
                                {t('onboarding.sports.side')}
                              </span>
                              <Select
                                id={`side-${sport.id}`}
                                value={detail.dominantSide ?? 'none'}
                                onChange={(event) =>
                                  setDraft((current) =>
                                    setSportDetail(current, sport.id, {
                                      dominantSide: event.target
                                        .value as NonNullable<
                                        typeof detail.dominantSide
                                      >,
                                    }),
                                  )
                                }
                              >
                                <option value="none">
                                  {t('enums.sides.none')}
                                </option>
                                <option value="left">
                                  {t('enums.sides.left')}
                                </option>
                                <option value="right">
                                  {t('enums.sides.right')}
                                </option>
                              </Select>
                            </label>
                          ) : null}
                          <label
                            className="flex items-center justify-between gap-3"
                            htmlFor={`next-${sport.id}`}
                          >
                            <span className="text-muted">
                              {t('onboarding.sports.nextSession')}
                            </span>
                            <input
                              id={`next-${sport.id}`}
                              type="datetime-local"
                              value={detail.nextSessionAt ?? ''}
                              onChange={(event) =>
                                setDraft((current) =>
                                  setSportDetail(current, sport.id, {
                                    nextSessionAt:
                                      event.target.value || undefined,
                                  }),
                                )
                              }
                              className="rounded border border-field-border bg-surface px-2 py-1 text-foreground"
                            />
                          </label>
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        )
      }

      case 'schedule':
        return (
          <div className="flex flex-col gap-3">
            <SectionHeader
              title={t('onboarding.schedule.title')}
              help={t('onboarding.schedule.help')}
            />
            {WEEKDAYS.map((day) => {
              const dayActivities = draft.weeklySchedule[day] ?? []
              return (
                <div
                  key={day}
                  className="flex flex-col gap-2 rounded-md border border-border p-3"
                >
                  <span className="text-sm font-medium">
                    {t(`enums.weekdays.${day}`)}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {draft.sports.map((sport) => (
                      <DayToggle
                        key={sport}
                        day={`${day}-${sport}`}
                        label={t(
                          SPORTS.find((item) => item.id === sport)?.nameKey ??
                            `sports.names.${sport}`,
                        )}
                        selected={dayActivities.includes(sport)}
                        onToggle={(selected) =>
                          update({
                            weeklySchedule: {
                              ...draft.weeklySchedule,
                              [day]: toggleIn(dayActivities, sport, selected),
                            },
                          })
                        }
                      />
                    ))}
                  </div>
                  <span className="text-xs text-muted">
                    {dayActivities.length === 0
                      ? t('onboarding.schedule.rest')
                      : ''}
                  </span>
                </div>
              )
            })}
          </div>
        )

      case 'goals':
        return (
          <div className="flex flex-col gap-3">
            <SectionHeader
              title={t('onboarding.goals.title')}
              help={t('onboarding.goals.help')}
            />
            {GOALS.map((goal) => (
              <CheckRow
                key={goal}
                id={`goal-${goal}`}
                label={t(`enums.goals.${goal}`)}
                checked={draft.goals.includes(goal)}
                onChange={(checked) =>
                  update({ goals: toggleIn(draft.goals, goal, checked) })
                }
              />
            ))}
          </div>
        )

      case 'equipment':
        return (
          <div className="flex flex-col gap-3">
            <SectionHeader
              title={t('onboarding.equipment.title')}
              help={t('onboarding.equipment.help')}
            />
            {EQUIPMENT.map((item) => (
              <CheckRow
                key={item}
                id={`equipment-${item}`}
                label={t(`enums.equipment.${item}`)}
                checked={draft.equipment.includes(item)}
                onChange={(checked) =>
                  update({
                    equipment: toggleIn(draft.equipment, item, checked),
                  })
                }
              />
            ))}
          </div>
        )

      case 'sensitive':
        return (
          <div className="flex flex-col gap-3">
            <SectionHeader
              title={t('onboarding.sensitive.title')}
              help={t('onboarding.sensitive.help')}
            />
            {REGIONS.map((region) => (
              <CheckRow
                key={region}
                id={`region-${region}`}
                label={t(`enums.regions.${region}`)}
                checked={draft.sensitiveRegions.includes(region)}
                onChange={(checked) =>
                  update({
                    sensitiveRegions: toggleIn(
                      draft.sensitiveRegions,
                      region,
                      checked,
                    ),
                  })
                }
              />
            ))}
          </div>
        )

      case 'preferences':
        return (
          <div className="flex flex-col gap-3">
            <SectionHeader
              title={t('onboarding.preferences.title')}
              help={t('onboarding.preferences.help')}
            />
            <label className="flex flex-col gap-1 text-sm" htmlFor="minutes">
              <span>{t('onboarding.preferences.minutes')}</span>
              <NumberInput
                id="minutes"
                min={MIN_SESSION_MINUTES}
                max={MAX_SESSION_MINUTES}
                step={5}
                value={draft.preferredSessionMinutes}
                onChange={(value) =>
                  update({
                    preferredSessionMinutes: clamp(
                      value,
                      MIN_SESSION_MINUTES,
                      MAX_SESSION_MINUTES,
                    ),
                  })
                }
                className="w-24 rounded border border-field-border bg-surface px-2 py-1 text-foreground"
              />
            </label>
            <div className="flex flex-col gap-1 text-sm">
              <span>{t('onboarding.preferences.setRest')}</span>
              <div className="flex flex-wrap gap-2">
                {SET_REST_OPTIONS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={draft.setRestSeconds === value}
                    onClick={() => update({ setRestSeconds: value })}
                    className={[
                      'min-h-9 rounded-full border px-3 text-sm tabular-nums transition-colors',
                      draft.setRestSeconds === value
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-field-border text-muted',
                    ].join(' ')}
                  >
                    {value} {t('units.seconds')}
                  </button>
                ))}
              </div>
            </div>
            <CheckRow
              id="reminder"
              label={t('onboarding.preferences.reminder')}
              checked={draft.reminderEnabled}
              onChange={(checked) => update({ reminderEnabled: checked })}
            />
            <label className="flex flex-col gap-1 text-sm" htmlFor="reminder">
              <span>{t('onboarding.preferences.reminderTime')}</span>
              <input
                id="reminder"
                type="time"
                value={draft.reminderTime}
                disabled={!draft.reminderEnabled}
                onChange={(event) =>
                  update({ reminderTime: event.target.value })
                }
                className="w-32 rounded border border-field-border bg-surface px-2 py-1 text-foreground disabled:opacity-40"
              />
            </label>
          </div>
        )

      case 'assessment':
        return (
          <div className="flex flex-col gap-3">
            <SectionHeader
              title={t('onboarding.assessment.title')}
              help={t('onboarding.assessment.help')}
            />
            <label className="flex items-center gap-3 rounded-md border border-border p-3 text-sm">
              <input
                type="radio"
                name="assessment"
                checked={draft.assessmentChoice === 'skip'}
                onChange={() => update({ assessmentChoice: 'skip' })}
                style={{ accentColor: 'var(--accent)' }}
              />
              {t('onboarding.assessment.skip')}
            </label>
            <label className="flex items-center gap-3 rounded-md border border-border p-3 text-sm">
              <input
                type="radio"
                name="assessment"
                checked={draft.assessmentChoice === 'later'}
                onChange={() => update({ assessmentChoice: 'later' })}
                style={{ accentColor: 'var(--accent)' }}
              />
              {t('onboarding.assessment.later')}
            </label>
          </div>
        )

      case 'plan':
        return (
          <div className="flex flex-col gap-3">
            <SectionHeader
              title={t('onboarding.plan.title')}
              help={t('onboarding.plan.help')}
            />
            <ul className="flex flex-col gap-2">
              {previewPlan.days.map((day) => (
                <li
                  key={day.day}
                  className="flex flex-col gap-1 rounded-md border border-border p-3"
                >
                  <span className="text-sm font-medium">
                    {t(`enums.weekdays.${day.day}`)}
                  </span>
                  <span className="text-xs text-muted">
                    {day.activities.length === 0
                      ? t('onboarding.schedule.rest')
                      : day.activities
                          .map((activity) =>
                            t(
                              SPORTS.find((item) => item.id === activity)
                                ?.nameKey ?? `sports.names.${activity}`,
                            ),
                          )
                          .join(' · ')}
                  </span>
                </li>
              ))}
            </ul>
            <ul className="list-disc pl-5 text-xs text-muted">
              {planReasons(draft).map((reason) => (
                <li key={reason.key}>{t(reason.key, reason.params)}</li>
              ))}
            </ul>
          </div>
        )
    }
  }

  return (
    <div
      className="mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-4 p-4 text-foreground"
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 1rem)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 1rem)',
      }}
    >
      <header className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold">{t('onboarding.title')}</h1>
          <p className="text-xs text-muted">
            {t('onboarding.progress', {
              current: stepIndex + 1,
              total: ONBOARDING_STEPS.length,
            })}
          </p>
        </div>
        <LanguageSwitcher />
      </header>

      <div className="bg-surface-secondary h-1 w-full overflow-hidden rounded-full">
        <motion.div
          className="bg-gradient-accent h-full rounded-full"
          initial={false}
          animate={{
            width: `${((stepIndex + 1) / ONBOARDING_STEPS.length) * 100}%`,
          }}
          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
        />
      </div>

      <motion.div
        key={stepIndex}
        variants={pageVariants}
        initial="hidden"
        animate="show"
        className="flex-1"
      >
        {renderStep()}
      </motion.div>

      <footer className="flex items-center justify-between gap-2">
        <Button
          variant="tertiary"
          isDisabled={isFirst}
          onPress={() => setStepIndex((index) => Math.max(0, index - 1))}
        >
          {t('onboarding.back')}
        </Button>
        {isLast ? (
          <Button
            variant="primary"
            isDisabled={!canContinue || saving}
            onPress={() => {
              void finish()
            }}
          >
            {t('onboarding.finish')}
          </Button>
        ) : (
          <Button
            variant="primary"
            isDisabled={!canContinue}
            onPress={() =>
              setStepIndex((index) =>
                Math.min(ONBOARDING_STEPS.length - 1, index + 1),
              )
            }
          >
            {t('onboarding.next')}
          </Button>
        )}
      </footer>
    </div>
  )
}
