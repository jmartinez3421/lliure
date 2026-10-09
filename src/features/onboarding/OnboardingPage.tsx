import { Button } from '@heroui/react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'
import { routines } from '@/content'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import type {
  BodyRegion,
  Equipment,
  Goal,
  Sport,
} from '@/domain/shared/taxonomy'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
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
  setSportEnabled,
  WEEKDAYS,
  weekStartOf,
  type OnboardingDraft,
} from './model'

const SPORTS: Sport[] = ['crossfit', 'kickboxing', 'mma', 'hiking']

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
    <div className="flex items-center gap-3 rounded-md border border-foreground/10 p-3">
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
          ? 'border-accent bg-accent/10 text-accent'
          : 'border-foreground/20 text-foreground/80',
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
      <p className="text-sm text-foreground/60">{help}</p>
    </div>
  )
}

export function OnboardingPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const repositories = useRepositoriesOrNull()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale

  const [draft, setDraft] = useState<OnboardingDraft>(() => createDraft(locale))
  const [stepIndex, setStepIndex] = useState(0)
  const [saving, setSaving] = useState(false)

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

  const routineNames = useMemo(
    () => new Map(routines.map((routine) => [routine.id, routine.name])),
    [],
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
            <p className="text-xs text-foreground/50">{t('app.disclaimer')}</p>
            <CheckRow
              id="accept-purpose"
              label={t('onboarding.welcome.accept')}
              checked={draft.purposeAccepted}
              onChange={(checked) => update({ purposeAccepted: checked })}
            />
          </div>
        )

      case 'sports':
        return (
          <div className="flex flex-col gap-3">
            <SectionHeader
              title={t('onboarding.sports.title')}
              help={t('onboarding.sports.help')}
            />
            {SPORTS.map((sport) => (
              <CheckRow
                key={sport}
                id={`sport-${sport}`}
                label={t(`enums.sports.${sport}`)}
                checked={draft.sports.includes(sport)}
                onChange={(checked) =>
                  setDraft((current) =>
                    setSportEnabled(current, sport, checked),
                  )
                }
              >
                {draft.sports.includes(sport) ? (
                  <span className="flex items-center gap-2 text-xs text-foreground/60">
                    <input
                      type="number"
                      min={1}
                      max={7}
                      value={draft.weeklySessions[sport]}
                      aria-label={`${t(`enums.sports.${sport}`)} ${t('onboarding.perWeek', { count: draft.weeklySessions[sport] })}`}
                      onChange={(event) =>
                        update({
                          weeklySessions: {
                            ...draft.weeklySessions,
                            [sport]: clamp(Number(event.target.value), 1, 7),
                          },
                        })
                      }
                      className="w-14 rounded border border-foreground/20 bg-surface px-1 py-1 text-center text-foreground"
                    />
                    <span>
                      {t('onboarding.perWeek', {
                        count: draft.weeklySessions[sport],
                      })}
                    </span>
                  </span>
                ) : null}
              </CheckRow>
            ))}
          </div>
        )

      case 'schedule':
        return (
          <div className="flex flex-col gap-3">
            <SectionHeader
              title={t('onboarding.schedule.title')}
              help={t('onboarding.schedule.help')}
            />
            <p className="text-sm font-medium">
              {t('onboarding.schedule.trainingDays')}
            </p>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => (
                <DayToggle
                  key={day}
                  day={`training-${day}`}
                  label={t(`enums.weekdays.${day}`)}
                  selected={draft.trainingDays.includes(day)}
                  onToggle={(selected) =>
                    update({
                      trainingDays: toggleIn(draft.trainingDays, day, selected),
                    })
                  }
                />
              ))}
            </div>
            <p className="text-sm font-medium">
              {t('onboarding.schedule.doubleDays')}{' '}
              <span className="text-foreground/50">
                ({t('onboarding.optional')})
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => (
                <DayToggle
                  key={day}
                  day={`double-${day}`}
                  label={t(`enums.weekdays.${day}`)}
                  selected={draft.doubleDays.includes(day)}
                  disabled={!draft.trainingDays.includes(day)}
                  onToggle={(selected) =>
                    update({
                      doubleDays: toggleIn(draft.doubleDays, day, selected),
                    })
                  }
                />
              ))}
            </div>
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
              <input
                id="minutes"
                type="number"
                min={MIN_SESSION_MINUTES}
                max={MAX_SESSION_MINUTES}
                step={5}
                value={draft.preferredSessionMinutes}
                onChange={(event) =>
                  update({
                    preferredSessionMinutes: clamp(
                      Number(event.target.value),
                      MIN_SESSION_MINUTES,
                      MAX_SESSION_MINUTES,
                    ),
                  })
                }
                className="w-24 rounded border border-foreground/20 bg-surface px-2 py-1 text-foreground"
              />
            </label>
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
                className="w-32 rounded border border-foreground/20 bg-surface px-2 py-1 text-foreground disabled:opacity-40"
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
            <label className="flex items-center gap-3 rounded-md border border-foreground/10 p-3 text-sm">
              <input
                type="radio"
                name="assessment"
                checked={draft.assessmentChoice === 'skip'}
                onChange={() => update({ assessmentChoice: 'skip' })}
                style={{ accentColor: 'var(--accent)' }}
              />
              {t('onboarding.assessment.skip')}
            </label>
            <label className="flex items-center gap-3 rounded-md border border-foreground/10 p-3 text-sm">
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
                  className="flex flex-col gap-1 rounded-md border border-foreground/10 p-3"
                >
                  <span className="text-sm font-medium">
                    {t(`enums.weekdays.${day.day}`)}
                  </span>
                  <span className="text-xs text-foreground/70">
                    {day.routineIds.length === 0
                      ? '—'
                      : day.routineIds
                          .map((id) => {
                            const name = routineNames.get(id)
                            return name ? localize(name, locale) : id
                          })
                          .join(' · ')}
                  </span>
                </li>
              ))}
            </ul>
            <ul className="list-disc pl-5 text-xs text-foreground/60">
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
      className="mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-4 bg-background p-4 text-foreground"
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 1rem)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 1rem)',
      }}
    >
      <header className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold">{t('onboarding.title')}</h1>
          <p className="text-xs text-foreground/60">
            {t('onboarding.progress', {
              current: stepIndex + 1,
              total: ONBOARDING_STEPS.length,
            })}
          </p>
        </div>
        <LanguageSwitcher />
      </header>

      <div className="flex-1">{renderStep()}</div>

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
