import { Button, Card } from '@heroui/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { ProgressRing } from '@/components/charts/ProgressRing'
import { BrandMark } from '@/components/ui/BrandMark'
import { exercises, routines } from '@/content'
import { weeklyAdherence } from '@/domain/progress/metrics'
import type { Restriction, Weekday, WeeklyPlan } from '@/domain/profile/types'
import { generateRecommendation } from '@/domain/recommendation/engine'
import { sportCatalog, sportNameKey } from '@/domain/sports'
import type { Recommendation } from '@/domain/recommendation/types'
import { checkInForDay } from '@/domain/session/checkin'
import type {
  ActivityKind,
  DailyCheckIn,
  SessionLog,
} from '@/domain/session/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import { useStartSession } from '@/features/player/startSession'
import { weekStartOf } from '@/features/onboarding/model'
import { useProfile } from '@/hooks/useProfile'
import { nowEpochMs } from '@/lib/time'
import { CheckInForm } from './CheckInForm'
import { CheckInSummary } from './CheckInSummary'
import { RecommendationView } from './RecommendationView'

const WEEKDAY_BY_INDEX: Weekday[] = [
  'sun',
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
]

const BASELINE_CHECKIN_ID = 'home-baseline'
/** Minutos hasta la sesión programada cuando no hay check-in (no inminente). */
const BASELINE_ACTIVITY_MINUTES = 240

/**
 * Construye el check-in efectivo del home. Si el usuario ya hizo check-in, se
 * usa tal cual (rellenando la próxima actividad desde la agenda si faltaba).
 * Si no, se parte de una base neutra **con todos los parámetros disponibles**:
 * agenda del día, duración preferida y carga reciente (estos dos últimos los
 * aporta el motor). Así la home siempre recomienda con todo el contexto.
 */
function buildEffectiveCheckIn(
  todayCheckIn: DailyCheckIn | undefined,
  firstActivity: ActivityKind | undefined,
  availableMinutes: number,
  now: Date,
): DailyCheckIn {
  const activity = firstActivity
    ? { kind: firstActivity, startsInMinutes: BASELINE_ACTIVITY_MINUTES }
    : undefined

  if (todayCheckIn) {
    return todayCheckIn.nextActivity || !activity
      ? todayCheckIn
      : { ...todayCheckIn, nextActivity: activity }
  }

  return {
    id: BASELINE_CHECKIN_ID,
    createdAt: now.toISOString(),
    stiffness: 0,
    fatigue: 0,
    pain: 0,
    painRegions: [],
    domsRegions: [],
    redFlags: [],
    availableMinutes,
    nextActivity: activity,
  }
}

export function TodayPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const repositories = useRepositoriesOrNull()
  const { profile, loaded: profileLoaded } = useProfile()
  const startSource = useStartSession()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale

  const [sessions, setSessions] = useState<SessionLog[]>([])
  const [checkIns, setCheckIns] = useState<DailyCheckIn[]>([])
  const [restrictions, setRestrictions] = useState<Restriction[]>([])
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlan | undefined>(
    undefined,
  )
  const [nowMs, setNowMs] = useState(0)
  const [editing, setEditing] = useState(false)
  const [dataLoaded, setDataLoaded] = useState(repositories === undefined)

  useEffect(() => {
    if (!repositories) return
    let active = true
    const planId = `plan-${weekStartOf(new Date(nowEpochMs()))}`
    Promise.all([
      repositories.sessions.list().catch(() => []),
      repositories.checkIns.list().catch(() => []),
      repositories.restrictions.list().catch(() => []),
      repositories.profile.getWeeklyPlan(planId).catch(() => undefined),
    ]).then(
      ([loadedSessions, loadedCheckIns, loadedRestrictions, loadedPlan]) => {
        if (!active) return
        setSessions(loadedSessions)
        setCheckIns(loadedCheckIns)
        setRestrictions(loadedRestrictions)
        setWeeklyPlan(loadedPlan)
        setNowMs(nowEpochMs())
        setDataLoaded(true)
      },
    )
    return () => {
      active = false
    }
  }, [repositories])

  const now = nowMs ? new Date(nowMs) : undefined
  const todayCheckIn = now ? checkInForDay(checkIns, now) : undefined

  const hour = now ? now.getHours() : 12
  const greetingKey =
    hour < 12
      ? 'today.greeting.morning'
      : hour < 20
        ? 'today.greeting.afternoon'
        : 'today.greeting.evening'
  const dateLabel = now
    ? now.toLocaleDateString(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      })
    : ''

  const week = now ? weeklyAdherence(sessions, now, 1)[0] : undefined
  const weekSessions = week?.sessions ?? 0
  const weekMinutes = week?.minutes ?? 0
  const planned = profile?.trainingDays.length ?? 0

  const weekday = now ? WEEKDAY_BY_INDEX[now.getDay()] : undefined
  const todayPlan = weeklyPlan?.days.find((day) => day.day === weekday)
  const todayActivities = weekday
    ? (profile?.weeklySchedule?.[weekday] ?? todayPlan?.activities ?? [])
    : []
  const activeActivities = todayActivities.filter(
    (activity) => activity !== 'rest',
  )

  // Un único check-in efectivo: real si existe, base neutra con la agenda si no.
  const effectiveCheckIn =
    profile && now
      ? buildEffectiveCheckIn(
          todayCheckIn,
          activeActivities[0],
          profile.preferredSessionMinutes,
          now,
        )
      : undefined

  // En descanso priorizamos recuperación; el resto de parámetros se mantienen.
  const effectiveProfile =
    profile && !effectiveCheckIn?.nextActivity
      ? {
          ...profile,
          goals: [
            'recovery',
            'general-mobility',
            ...profile.goals,
          ] as typeof profile.goals,
        }
      : profile

  const recommendation: Recommendation | undefined =
    effectiveCheckIn && effectiveProfile && nowMs
      ? generateRecommendation(
          {
            checkIn: effectiveCheckIn,
            profile: effectiveProfile,
            recentSessions: sessions,
            recentCheckIns: checkIns,
            restrictions,
            now: new Date(nowMs),
          },
          { exercises, routines },
        )
      : undefined

  const recommended = recommendation?.primary

  async function handleSubmit(checkIn: DailyCheckIn) {
    if (repositories) {
      try {
        await repositories.checkIns.save(checkIn)
      } catch {
        // Sin persistencia: seguimos mostrando la recomendación.
      }
    }
    setCheckIns((current) => [
      ...current.filter((item) => item.id !== checkIn.id),
      checkIn,
    ])
    setEditing(false)
  }

  function startSession(routine: NonNullable<Recommendation['primary']>) {
    startSource({
      templateId: routine.templateId,
      titleKey: routine.titleKey,
      items: routine.items,
    })
  }

  if (!profileLoaded || !dataLoaded) return null

  if (!profile) {
    return (
      <section className="flex flex-col gap-4">
        <BrandMark />
        <div>
          <h1 className="text-2xl font-semibold">{t('pages.today.title')}</h1>
          <p className="text-sm text-muted">{t('pages.today.subtitle')}</p>
        </div>
        <Card>
          <Card.Header>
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
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-5">
      <BrandMark />

      <Card className="bg-gradient-surface">
        <Card.Content className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs capitalize tracking-wide text-muted">
                {dateLabel}
              </p>
              <h1 className="mt-0.5 text-xl font-semibold">{t(greetingKey)}</h1>
              {activeActivities.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1">
                  {activeActivities.map((activity) => (
                    <span
                      key={activity}
                      className="rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent"
                    >
                      {t(sportNameKey(sportCatalog, activity))}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-sm text-muted">
                  {t('today.plan.rest')}
                </p>
              )}
            </div>
            <ProgressRing
              value={weekSessions}
              max={Math.max(planned, 1)}
              centerLabel={`${weekSessions}/${planned}`}
              caption={t('today.week.caption')}
              ariaLabel={`${t('today.week.planned')}: ${weekSessions} / ${planned}`}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {recommended ? (
              <Button
                variant="primary"
                onPress={() => startSession(recommended)}
              >
                {t('recommendation.start')} ·{' '}
                {t('recommendation.minutes', {
                  count: recommended.estimatedMinutes,
                })}
              </Button>
            ) : null}
            <span className="text-xs text-muted">
              {t('today.week.sessions')}: {weekSessions} ·{' '}
              {t('today.week.minutes')}: {weekMinutes}
            </span>
          </div>
        </Card.Content>
      </Card>

      {recommendation ? (
        <div className="flex flex-col gap-3">
          {!todayCheckIn ? (
            <p className="text-xs text-muted">
              {t('today.recommendation.baseHint')}
            </p>
          ) : null}
          <RecommendationView
            recommendation={recommendation}
            onStart={startSession}
          />
        </div>
      ) : null}

      {todayCheckIn && !editing ? (
        <CheckInSummary
          checkIn={todayCheckIn}
          history={checkIns}
          onEdit={() => setEditing(true)}
        />
      ) : (
        <CheckInForm
          availableMinutesDefault={profile.preferredSessionMinutes}
          initial={todayCheckIn}
          onSubmit={(checkIn) => {
            void handleSubmit(checkIn)
          }}
          onCancel={editing ? () => setEditing(false) : undefined}
        />
      )}

      <p className="text-center text-xs text-muted">
        {t('app.name')} · {t('app.tagline')}
      </p>
    </section>
  )
}
