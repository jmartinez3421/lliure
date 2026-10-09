import { Button, Card } from '@heroui/react'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'
import { sportCatalog, sportNameKey } from '@/domain/sports'
import {
  DEFAULT_SET_REST_SECONDS,
  SET_REST_OPTIONS,
  type AppSettings,
} from '@/domain/profile/types'
import { useProfile } from '@/hooks/useProfile'
import { setAnalyticsConsent } from '@/hooks/useAnalytics'
import { RemindersSection } from './RemindersSection'

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  locale: 'es',
  haptics: true,
  sound: true,
  voice: false,
  analyticsConsent: false,
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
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
  const [settings, setSettings] = useState<AppSettings | undefined>(undefined)
  const [loaded, setLoaded] = useState(repositories === undefined)

  useEffect(() => {
    if (!repositories) return
    repositories.settings
      .get()
      .then((value) => {
        const resolved = value ?? DEFAULT_SETTINGS
        setSettings(resolved)
        setAnalyticsConsent(resolved.analyticsConsent ?? false)
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
  }, [repositories])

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
            <span>{t('language.label')}</span>
            <LanguageSwitcher />
          </div>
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
          <CheckRow
            label={t('settings.voice')}
            checked={current.voice}
            onChange={(value) => void update({ voice: value })}
          />
          <CheckRow
            label={t('settings.analytics')}
            checked={current.analyticsConsent ?? false}
            onChange={(value) => {
              setAnalyticsConsent(value)
              void update({ analyticsConsent: value })
            }}
          />
          <p className="text-xs text-muted">{t('settings.analyticsHelp')}</p>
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

export function ProfilePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { profile, loaded } = useProfile()

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{t('pages.profile.title')}</h1>
        <p className="text-sm text-muted">{t('pages.profile.subtitle')}</p>
      </div>

      {!loaded ? null : profile ? (
        <Card>
          <Card.Content>
            <dl className="flex flex-col gap-2 text-sm">
              <Row
                label={t('profileDetails.sports')}
                value={profile.sports
                  .map((sport) => {
                    const name = t(sportNameKey(sportCatalog, sport))
                    const detail = profile.sportProfiles?.find(
                      (candidate) => candidate.sportId === sport,
                    )
                    if (!detail) return name
                    const parts = [
                      t(`enums.priorities.${detail.priority}`),
                      t(`enums.levels.${detail.level}`),
                    ]
                    if (detail.seasonPhase) {
                      parts.push(t(`enums.seasonPhases.${detail.seasonPhase}`))
                    }
                    return `${name} (${parts.join(' · ')})`
                  })
                  .join(', ')}
              />
              <Row
                label={t('profileDetails.days')}
                value={profile.trainingDays
                  .map((day) => t(`enums.weekdays.${day}`))
                  .join(', ')}
              />
              <Row
                label={t('profileDetails.goals')}
                value={profile.goals
                  .map((goal) => t(`enums.goals.${goal}`))
                  .join(', ')}
              />
              <Row
                label={t('profileDetails.minutes')}
                value={t('profileDetails.minutesValue', {
                  count: profile.preferredSessionMinutes,
                })}
              />
            </dl>
            <div className="mt-4">
              <Button
                variant="primary"
                onPress={() => {
                  void navigate('/onboarding')
                }}
              >
                {t('profileDetails.edit')}
              </Button>
            </div>
          </Card.Content>
        </Card>
      ) : (
        <p className="text-sm text-muted">{t('profileDetails.empty')}</p>
      )}

      <SettingsSection />
      <SetRestSection />
      <RemindersSection />
    </section>
  )
}
