import { Button } from '@heroui/react'
import { motion } from 'framer-motion'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { TactileButton } from '@/components/gamification/TactileButton'
import { FlokiBubble } from '@/components/gamification/FlokiBubble'
import { ProgressTrack } from '@/components/gamification/ProgressTrack'
import { FlokiIdle } from '@/components/mascot/FlokiIdle'
import { TundraScene } from '@/components/mascot/TundraScene'
import { GoalIcon } from '@/components/ui/GoalIcon'
import { IconTile } from '@/components/ui/IconTile'
import { TimerIcon } from '@/components/ui/icons'
import { goalTone } from '@/components/ui/tones'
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
  icon,
  checked,
  onSelect,
}: {
  name: string
  label: string
  icon?: ReactNode
  checked: boolean
  onSelect: () => void
}) {
  return (
    <label className="chip-key min-h-16 w-full gap-3 text-base">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onSelect}
        className="order-last ml-auto"
      />
      {icon}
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
      className="tone-mint mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-4 p-4 text-foreground"
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 1rem)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 1rem)',
      }}
    >
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-lg">{t('onboarding.title')}</h1>
          <LanguageSwitcher />
        </div>
        <ProgressTrack
          label={t('onboarding.progress', {
            current: stepIndex + 1,
            total: QUICK_STEPS.length,
          })}
          current={stepIndex + 1}
          target={QUICK_STEPS.length}
        />
      </header>

      <motion.div
        key={step}
        variants={pageVariants}
        initial="hidden"
        animate="show"
        className="flex flex-1 flex-col gap-4"
      >
        <div className="block-tone relative overflow-hidden">
          <TundraScene />
          <div className="relative flex items-center gap-1 pr-4">
            <FlokiIdle className="-ml-1 w-36 shrink-0" />
            <div className="min-w-0 flex-1 py-3">
              <FlokiBubble onTone>
                {t(`onboarding.quick.${step}.help`)}
              </FlokiBubble>
            </div>
          </div>
        </div>
        <h2 id="step-title" className="text-2xl leading-tight text-balance">
          {t(`onboarding.quick.${step}.title`)}
        </h2>

        {step === 'goal' ? (
          <>
            <div
              role="radiogroup"
              aria-labelledby="step-title"
              className="flex flex-col gap-3"
            >
              {QUICK_GOALS.map((goal) => (
                <RadioRow
                  key={goal}
                  name="goal"
                  label={t(`enums.goals.${goal}`)}
                  icon={
                    <IconTile tone={goalTone(goal)}>
                      <GoalIcon goal={goal} />
                    </IconTile>
                  }
                  checked={draft.goals[0] === goal}
                  onSelect={() => setDraft({ ...draft, goals: [goal] })}
                />
              ))}
            </div>
            <p className="text-xs text-muted">{t('app.disclaimer')}</p>
          </>
        ) : step === 'minutes' ? (
          <div
            role="radiogroup"
            aria-labelledby="step-title"
            className="flex flex-col gap-3"
          >
            {QUICK_MINUTES.map((minutes) => (
              <RadioRow
                key={minutes}
                name="minutes"
                label={t('today.adjust.minutes', { count: minutes })}
                icon={
                  <IconTile tone="glacier">
                    <TimerIcon />
                  </IconTile>
                }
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
                    className="chip-key"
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

      <footer className="sticky bottom-0 -mx-4 flex flex-col gap-2 bg-background px-4 py-3">
        {/* Siempre a la vista: sin aceptarlo no se puede seguir. */}
        {step === 'goal' ? (
          <label className="flex min-h-12 items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={draft.purposeAccepted}
              onChange={(event) =>
                setDraft({ ...draft, purposeAccepted: event.target.checked })
              }
            />
            {t('onboarding.welcome.accept')}
          </label>
        ) : null}
        <div className="flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            isDisabled={stepIndex === 0}
            onPress={() => setStepIndex((index) => index - 1)}
          >
            {t('onboarding.back')}
          </Button>
          <TactileButton
            variant="primary"
            className="flex-1"
            isDisabled={!canContinue || saving}
            onPress={() => {
              if (isLast) void finish()
              else setStepIndex((index) => index + 1)
            }}
          >
            {isLast ? t('onboarding.quick.start') : t('onboarding.next')}
          </TactileButton>
        </div>
      </footer>
    </div>
  )
}
