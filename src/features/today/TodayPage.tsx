import { Button, Card } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { exercises, routines } from '@/content'
import { generateRecommendation } from '@/domain/recommendation/engine'
import type {
  GeneratedRoutine,
  Recommendation,
} from '@/domain/recommendation/types'
import type { PlayerPlan } from '@/domain/session/player'
import type { DailyCheckIn } from '@/domain/session/types'
import { useProfile } from '@/hooks/useProfile'
import { newId } from '@/lib/id'
import { CheckInForm } from './CheckInForm'
import { RecommendationView } from './RecommendationView'

export function TodayPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const repositories = useRepositoriesOrNull()
  const { profile, loaded } = useProfile()
  const [recommendation, setRecommendation] = useState<
    Recommendation | undefined
  >(undefined)

  async function handleCheckIn(checkIn: DailyCheckIn) {
    if (!profile) return

    if (repositories) {
      try {
        await repositories.checkIns.save(checkIn)
      } catch {
        // Sin persistencia: seguimos mostrando la recomendación.
      }
    }

    const recentSessions = repositories
      ? await repositories.sessions.list().catch(() => [])
      : []
    const restrictions = repositories
      ? await repositories.restrictions.list().catch(() => [])
      : []

    setRecommendation(
      generateRecommendation(
        { checkIn, profile, recentSessions, restrictions, now: new Date() },
        { exercises, routines },
      ),
    )
  }

  function startSession(routine: GeneratedRoutine) {
    const plan: PlayerPlan = {
      sessionId: newId(),
      templateId: routine.templateId,
      titleKey: routine.titleKey,
      items: routine.items,
    }
    void navigate('/player', { state: { plan } })
  }

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{t('pages.today.title')}</h1>
        <p className="text-sm text-foreground/60">
          {t('pages.today.subtitle')}
        </p>
      </div>

      {!loaded ? null : profile ? (
        <>
          <CheckInForm
            availableMinutesDefault={profile.preferredSessionMinutes}
            onSubmit={(checkIn) => {
              void handleCheckIn(checkIn)
            }}
          />
          {recommendation ? (
            <RecommendationView
              recommendation={recommendation}
              onStart={startSession}
            />
          ) : null}
        </>
      ) : (
        <Card>
          <Card.Header>
            <Card.Title>{t('bootstrap.heading')}</Card.Title>
            <Card.Description>{t('today.noProfile.body')}</Card.Description>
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
    </section>
  )
}
