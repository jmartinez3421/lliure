import { Button } from '@heroui/react'
import { motion } from 'framer-motion'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { TactileButton } from '@/components/gamification/TactileButton'
import { pageVariants } from '@/components/motion/variants'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'
import { SearchField } from '@/components/ui/SearchField'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { DEFAULT_WEEKLY_GOAL } from '@/domain/profile/goals'
import type { SupportedLocale } from '@/domain/shared/locales'
import { getSport, sportCatalog, type SportFamily } from '@/domain/sports'
import { useAnalytics } from '@/hooks/useAnalytics'
import { useProfile } from '@/hooks/useProfile'
import {
  buildInitialPlan,
  buildProfile,
  buildSettings,
  createQuickDraft,
  isQuickStepValid,
  newId,
  QUICK_GOALS,
  QUICK_MINUTES,
  QUICK_STEPS,
  setSportEnabled,
  weekStartOf,
  type OnboardingDraft,
} from './model'

/** Onboarding inicial. Quien ya tiene perfil lo edita desde Ajustes. */
export function OnboardingPage() {
  const { profile, loaded } = useProfile()
  if (!loaded) return <PageSkeleton />
  if (profile) return <Navigate to="/settings/profile" replace />
  return <QuickOnboarding />
}

function RadioRow({
  name,
  label,
  checked,
  onSelect,
}: {
  name: string
  label: string
  checked: boolean
  onSelect: () => void
}) {
  return (
    <label className="flex min-h-12 items-center gap-3 rounded-2xl bg-surface p-3 text-sm">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onSelect}
        className="h-5 w-5 shrink-0"
        style={{ accentColor: 'var(--accent)' }}
      />
      {label}
    </label>
  )
}

function QuickOnboarding() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const repositories = useRepositoriesOrNull()
  const track = useAnalytics()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale

  const [draft, setDraft] = useState<OnboardingDraft>(() =>
    createQuickDraft(locale),
  )
  const [stepIndex, setStepIndex] = useState(0)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')

  const step = QUICK_STEPS[stepIndex] ?? 'goal'
  const isLast = stepIndex === QUICK_STEPS.length - 1
  const canContinue = isQuickStepValid(draft, step)

  async function finish() {
    setSaving(true)
    setFailed(false)
    const now = new Date()
    // El idioma se puede cambiar durante el onboarding: vale el del final.
    const final = { ...draft, locale }
    const profile = buildProfile(final, newId(), now.toISOString())
    try {
      if (repositories) {
        const settings = await repositories.settings.get()
        await repositories.settings.save({
          ...buildSettings(final),
          weeklyGoal: DEFAULT_WEEKLY_GOAL,
          ...settings,
          locale,
        })
        await repositories.profile.saveWeeklyPlan(
          buildInitialPlan(profile, weekStartOf(now)),
        )
        await repositories.profile.save(profile)
      }
    } catch {
      setFailed(true)
      setSaving(false)
      return
    }
    const families = draft.sports
      .map((sport) => getSport(sportCatalog, sport)?.family)
      .filter((family): family is SportFamily => Boolean(family))
    track({
      name: 'onboarding_completed',
      sports: draft.sports.length,
      families: [...new Set(families)],
    })
    void navigate('/')
  }

  const needle = query.trim().toLowerCase()
  const sports = sportCatalog.sports.filter(
    (sport) =>
      draft.sports.includes(sport.id) ||
      t(sport.nameKey).toLowerCase().includes(needle),
  )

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
              total: QUICK_STEPS.length,
            })}
          </p>
        </div>
        <LanguageSwitcher />
      </header>

      <motion.div
        key={step}
        variants={pageVariants}
        initial="hidden"
        animate="show"
        className="flex flex-1 flex-col gap-4"
      >
        <div className="flex flex-col gap-1">
          <h2 id="step-title" className="text-xl font-semibold">
            {t(`onboarding.quick.${step}.title`)}
          </h2>
          <p className="text-sm text-muted">
            {t(`onboarding.quick.${step}.help`)}
          </p>
        </div>

        {step === 'goal' ? (
          <>
            <div
              role="radiogroup"
              aria-labelledby="step-title"
              className="flex flex-col gap-2"
            >
              {QUICK_GOALS.map((goal) => (
                <RadioRow
                  key={goal}
                  name="goal"
                  label={t(`enums.goals.${goal}`)}
                  checked={draft.goals[0] === goal}
                  onSelect={() => setDraft({ ...draft, goals: [goal] })}
                />
              ))}
            </div>
            <label className="flex min-h-12 items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={draft.purposeAccepted}
                onChange={(event) =>
                  setDraft({ ...draft, purposeAccepted: event.target.checked })
                }
                className="h-5 w-5 shrink-0"
                style={{ accentColor: 'var(--accent)' }}
              />
              {t('onboarding.welcome.accept')}
            </label>
            <p className="text-xs text-muted">{t('app.disclaimer')}</p>
          </>
        ) : step === 'minutes' ? (
          <div
            role="radiogroup"
            aria-labelledby="step-title"
            className="flex flex-col gap-2"
          >
            {QUICK_MINUTES.map((minutes) => (
              <RadioRow
                key={minutes}
                name="minutes"
                label={t('today.adjust.minutes', { count: minutes })}
                checked={draft.preferredSessionMinutes === minutes}
                onSelect={() =>
                  setDraft({ ...draft, preferredSessionMinutes: minutes })
                }
              />
            ))}
          </div>
        ) : (
          <>
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder={t('onboarding.sports.search')}
              label={t('onboarding.sports.search')}
            />
            <div
              role="group"
              aria-labelledby="step-title"
              className="flex flex-wrap gap-2"
            >
              {sports.map((sport) => {
                const selected = draft.sports.includes(sport.id)
                return (
                  <button
                    key={sport.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setDraft(setSportEnabled(draft, sport.id, !selected))
                    }
                    className={[
                      'min-h-11 rounded-full px-3.5 text-sm transition-colors',
                      selected
                        ? 'bg-accent-soft text-accent'
                        : 'bg-surface-secondary text-muted',
                    ].join(' ')}
                  >
                    {t(sport.nameKey)}
                  </button>
                )
              })}
            </div>
          </>
        )}
      </motion.div>

      {failed ? (
        <p role="alert" className="text-sm text-danger">
          {t('common.error')}
        </p>
      ) : null}

      <footer className="flex items-center justify-between gap-2">
        <Button
          variant="tertiary"
          isDisabled={stepIndex === 0}
          onPress={() => setStepIndex((index) => index - 1)}
        >
          {t('onboarding.back')}
        </Button>
        <TactileButton
          variant="primary"
          isDisabled={!canContinue || saving}
          onPress={() => {
            if (isLast) void finish()
            else setStepIndex((index) => index + 1)
          }}
        >
          {isLast ? t('onboarding.quick.start') : t('onboarding.next')}
        </TactileButton>
      </footer>
    </div>
  )
}
