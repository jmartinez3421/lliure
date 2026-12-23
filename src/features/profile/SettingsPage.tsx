import { isSpeechSupported } from '@/infrastructure/audio/speech'
import { Button, Card } from '@heroui/react'
import { ScreenHeader } from '@/components/ui/ScreenHeader'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { useAppTheme, type AppTheme } from '@/app/providers/theme'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'
import { NumberInput } from '@/components/ui/NumberInput'
import { Select } from '@/components/ui/Select'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { sportCatalog, sportNameKey } from '@/domain/sports'
import {
  DEFAULT_SET_REST_SECONDS,
  SET_REST_OPTIONS,
  type AppSettings,
  type UserProfile,
  type WeeklyGoalKind,
} from '@/domain/profile/types'
import { useProfile } from '@/hooks/useProfile'
import { useAnalyticsConsent } from '@/app/providers/analytics'
import { RemindersSection } from './RemindersSection'
import { RestrictionsSection } from './RestrictionsSection'

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  locale: 'es',
  haptics: true,
  sound: true,
  voice: false,
  analyticsConsent: false,
}

function Chips({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-1">{children}</div>
}

function ChipGroup({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <Chips>{children}</Chips>
    </div>
  )
}

/** Tarjeta de resumen del perfil: mismos chips y degradado que el resto. */
function ProfileSummary({
  profile,
  onEdit,
}: {
  profile: UserProfile
  onEdit: () => void
}) {
  const { t } = useTranslation()

  return (
    <Card>
      <Card.Content className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs uppercase tracking-wide text-muted">
            {t('profileDetails.overview')}
          </p>
          <Button size="sm" variant="secondary" onPress={onEdit}>
            {t('profileDetails.edit')}
          </Button>
        </div>

        <ChipGroup label={t('profileDetails.sports')}>
          {profile.sports.map((sport) => {
            const detail = profile.sportProfiles?.find(
              (candidate) => candidate.sportId === sport,
            )
            return (
              <span
                key={sport}
                className="rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent"
              >
                {t(sportNameKey(sportCatalog, sport))}
                {detail ? ` · ${t(`enums.priorities.${detail.priority}`)}` : ''}
              </span>
            )
          })}
        </ChipGroup>

        <ChipGroup label={t('profileDetails.goals')}>
          {profile.goals.map((goal) => (
            <span
              key={goal}
              className="rounded-full bg-brand-secondary/15 px-2 py-0.5 text-xs text-brand-secondary"
            >
              {t(`enums.goals.${goal}`)}
            </span>
          ))}
        </ChipGroup>

        <ChipGroup label={t('profileDetails.days')}>
          {profile.trainingDays.map((day) => (
            <span
              key={day}
              className="rounded-full bg-surface-secondary px-2 py-0.5 text-xs text-foreground"
            >
              {t(`enums.weekdays.${day}`)}
            </span>
          ))}
        </ChipGroup>

        <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-sm">
          <span className="text-muted">{t('profileDetails.minutes')}</span>
          <span className="tabular-nums">
            {t('profileDetails.minutesValue', {
              count: profile.preferredSessionMinutes,
            })}
          </span>
        </div>
      </Card.Content>
    </Card>
  )
}

function CheckRow({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        style={{ accentColor: 'var(--accent)' }}
      />
    </label>
  )
}

function SettingsSection() {
  const { t } = useTranslation()
  const repositories = useRepositoriesOrNull()
  const { theme, setTheme } = useAppTheme()
  const { setConsent } = useAnalyticsConsent()
  const [settings, setSettings] = useState<AppSettings | undefined>(undefined)
  const [loaded, setLoaded] = useState(repositories === undefined)

  useEffect(() => {
    if (!repositories) return
    repositories.settings
      .get()
      .then((value) => {
        const resolved = value ?? DEFAULT_SETTINGS
        setSettings(resolved)
        setConsent(resolved.analyticsConsent ?? false)
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
  }, [repositories, setConsent])

  async function update(patch: Partial<AppSettings>) {
    const next: AppSettings = { ...(settings ?? DEFAULT_SETTINGS), ...patch }
    setSettings(next)
    await repositories?.settings.save(next).catch(() => undefined)
  }

  if (!loaded) return null
  const current = settings ?? DEFAULT_SETTINGS

  return (
    <Card>
      <Card.Header>
        <SectionTitle>{t('settings.title')}</SectionTitle>
      </Card.Header>
      <Card.Content>
        <div className="flex flex-col gap-2 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span>{t('theme.label')}</span>
            <Select
              id="theme"
              aria-label={t('theme.label')}
              value={theme}
              onChange={(event) => {
                const value = event.target.value as AppTheme
                setTheme(value)
                void update({ theme: value })
              }}
            >
              <option value="dark">{t('theme.dark')}</option>
              <option value="light">{t('theme.light')}</option>
              <option value="system">{t('theme.system')}</option>
            </Select>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span>{t('language.label')}</span>
            <LanguageSwitcher />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span>{t('settings.weeklyGoal')}</span>
            <div className="flex items-center gap-2">
              <Select
                id="weekly-goal-kind"
                aria-label={t('settings.weeklyGoalKind')}
                value={current.weeklyGoal?.kind ?? 'sessions'}
                onChange={(event) =>
                  void update({
                    weeklyGoal: {
                      kind: event.target.value as WeeklyGoalKind,
                      target: current.weeklyGoal?.target ?? 3,
                    },
                  })
                }
              >
                <option value="sessions">
                  {t('progress.goal.kindSessions')}
                </option>
                <option value="minutes">
                  {t('progress.goal.kindMinutes')}
                </option>
              </Select>
              <NumberInput
                id="weekly-goal-target"
                aria-label={t('settings.weeklyGoalTarget')}
                min={1}
                max={30}
                value={current.weeklyGoal?.target ?? 3}
                onChange={(value) =>
                  void update({
                    weeklyGoal: {
                      kind: current.weeklyGoal?.kind ?? 'sessions',
                      target: value,
                    },
                  })
                }
                fullWidth={false}
                className="w-16 text-right tabular-nums"
              />
            </div>
          </div>
          <p className="text-xs text-muted">{t('settings.weeklyGoalHelp')}</p>

          <div className="flex items-center justify-between gap-3">
            <span>{t('settings.quietHours')}</span>
            <div className="flex items-center gap-2">
              <NumberInput
                id="quiet-start"
                aria-label={t('settings.quietStart')}
                min={0}
                max={23}
                value={current.quietHours?.start ?? 22}
                onChange={(value) =>
                  void update({
                    quietHours: {
                      start: value,
                      end: current.quietHours?.end ?? 7,
                    },
                  })
                }
                fullWidth={false}
                className="w-14 text-right tabular-nums"
              />
              <span aria-hidden>–</span>
              <NumberInput
                id="quiet-end"
                aria-label={t('settings.quietEnd')}
                min={0}
                max={23}
                value={current.quietHours?.end ?? 7}
                onChange={(value) =>
                  void update({
                    quietHours: {
                      start: current.quietHours?.start ?? 22,
                      end: value,
                    },
                  })
                }
                fullWidth={false}
                className="w-14 text-right tabular-nums"
              />
            </div>
          </div>
          <p className="text-xs text-muted">{t('settings.quietHoursHelp')}</p>

          <CheckRow
            label={t('settings.haptics')}
            checked={current.haptics}
            onChange={(value) => void update({ haptics: value })}
          />
          <CheckRow
            label={t('settings.sound')}
            checked={current.sound}
            onChange={(value) => void update({ sound: value })}
          />
          {isSpeechSupported() ? (
            <CheckRow
              label={t('settings.voice')}
              checked={current.voice}
              onChange={(value) => void update({ voice: value })}
            />
          ) : null}
          <CheckRow
            label={t('settings.analytics')}
            checked={current.analyticsConsent ?? false}
            onChange={(value) => {
              setConsent(value)
              void update({ analyticsConsent: value })
            }}
          />
          <p className="text-xs text-muted">{t('settings.analyticsHelp')}</p>
          <CheckRow
            label={t('settings.reducedMotion')}
            checked={current.reducedMotion ?? false}
            onChange={(value) => void update({ reducedMotion: value })}
          />
        </div>
      </Card.Content>
    </Card>
  )
}

function SetRestSection() {
  const { t } = useTranslation()
  const repositories = useRepositoriesOrNull()
  const [rest, setRest] = useState<number | undefined>(undefined)
  const [loaded, setLoaded] = useState(repositories === undefined)

  useEffect(() => {
    if (!repositories) return
    repositories.profile
      .get()
      .then((profile) => {
        setRest(profile?.setRestSeconds ?? DEFAULT_SET_REST_SECONDS)
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
  }, [repositories])

  async function update(value: number) {
    setRest(value)
    const profile = await repositories?.profile.get().catch(() => undefined)
    if (profile) {
      await repositories?.profile
        .save({ ...profile, setRestSeconds: value })
        .catch(() => undefined)
    }
  }

  if (!loaded || rest === undefined) return null

  return (
    <Card>
      <Card.Header>
        <SectionTitle>{t('settings.setRest')}</SectionTitle>
      </Card.Header>
      <Card.Content>
        <div className="flex flex-wrap gap-2">
          {SET_REST_OPTIONS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={rest === value}
              onClick={() => {
                void update(value)
              }}
              className={[
                'min-h-9 rounded-full border px-3 text-sm tabular-nums transition-colors',
                rest === value
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-field-border text-muted',
              ].join(' ')}
            >
              {value} {t('units.seconds')}
            </button>
          ))}
        </div>
      </Card.Content>
    </Card>
  )
}

export function SettingsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { profile, loaded } = useProfile()

  return (
    <section className="flex flex-col gap-6">
      <ScreenHeader
        title={t('pages.settings.title')}
        description={t('pages.settings.subtitle')}
        backTo="/den"
      />

      {!loaded ? (
        <PageSkeleton />
      ) : profile ? (
        <ProfileSummary
          profile={profile}
          onEdit={() => {
            void navigate('/settings/profile')
          }}
        />
      ) : (
        <Card>
          <Card.Header>
            <Card.Description>{t('profileDetails.empty')}</Card.Description>
          </Card.Header>
          <Card.Content>
            <Button
              variant="primary"
              onPress={() => {
                void navigate('/onboarding')
              }}
            >
              {t('onboarding.start')}
            </Button>
          </Card.Content>
        </Card>
      )}

      <RestrictionsSection />
      <SettingsSection />
      <SetRestSection />
      <RemindersSection />
      <Card>
        <Card.Content>
          <Link
            to="/data"
            className="text-sm text-accent underline-offset-2 hover:underline"
          >
            {t('data.title')}
          </Link>
        </Card.Content>
      </Card>
    </section>
  )
}
