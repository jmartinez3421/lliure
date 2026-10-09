import { Button, Card } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useProfile } from '@/hooks/useProfile'

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-foreground/60">{label}</dt>
      <dd className="text-right">{value || '—'}</dd>
    </div>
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
        <p className="text-sm text-foreground/60">
          {t('pages.profile.subtitle')}
        </p>
      </div>

      {!loaded ? null : profile ? (
        <Card>
          <Card.Content>
            <dl className="flex flex-col gap-2 text-sm">
              <Row
                label={t('profileDetails.sports')}
                value={profile.sports
                  .map((sport) => t(`enums.sports.${sport}`))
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
        <p className="text-sm text-foreground/60">
          {t('profileDetails.empty')}
        </p>
      )}
    </section>
  )
}
