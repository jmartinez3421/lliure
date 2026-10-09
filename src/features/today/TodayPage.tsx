import { Button, Card } from '@heroui/react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { BrandMark } from '@/components/ui/BrandMark'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { exercises, routines } from '@/content'
import { weeklyAdherence } from '@/domain/progress/metrics'
import { planDay, type PlannedRoutine } from '@/domain/planning/daily-plan'
import type { Restriction, Weekday, WeeklyPlan } from '@/domain/profile/types'
import { generateRecommendation } from '@/domain/recommendation/engine'
import type {
  GeneratedRoutine,
  Recommendation,
} from '@/domain/recommendation/types'
import type { RoutineTemplate } from '@/domain/routine/types'
import { checkInForDay } from '@/domain/session/checkin'
import type { DailyCheckIn, SessionLog } from '@/domain/session/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-gradient-surface p-3 text-center">
      <p className="text-lg font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  )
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

  const quickRoutines = useMemo(
    () =>
      [...routines]
        .sort((a, b) => a.estimatedMinutes - b.estimatedMinutes)
        .slice(0, 4),
    [],
  )

  const now = nowMs ? new Date(nowMs) : undefined
  const todayCheckIn = now ? checkInForDay(checkIns, now) : undefined

  const recommendation: Recommendation | undefined =
    profile && todayCheckIn && nowMs
      ? generateRecommendation(
          {
            checkIn: todayCheckIn,
            profile,
            recentSessions: sessions,
            recentCheckIns: checkIns,
            restrictions,
            now: new Date(nowMs),
          },
          { exercises, routines },
        )
      : undefined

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
  const dailyPlan =
    profile && weekday && now
      ? planDay({
          profile,
          day: weekday,
          activities: todayActivities,
          recentSessions: sessions,
          catalog: { exercises, routines },
          now,
        })
      : undefined
  const hasPlan =
    todayActivities.length > 0 || (dailyPlan?.routines.length ?? 0) > 0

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

  function startSession(routine: GeneratedRoutine) {
    startSource({
      templateId: routine.templateId,
      titleKey: routine.titleKey,
      items: routine.items,
    })
  }

  function startTemplate(routine: RoutineTemplate) {
    startSource({
      templateId: routine.id,
      titleKey: 'player.title',
      items: routine.items,
    })
  }

  function startPlanned(routine: PlannedRoutine) {
    startSource({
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

      <div>
        <h1 className="text-2xl font-semibold">{t(greetingKey)}</h1>
        <p className="text-sm text-muted capitalize">{dateLabel}</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Stat label={t('today.week.sessions')} value={String(weekSessions)} />
        <Stat label={t('today.week.minutes')} value={String(weekMinutes)} />
        <Stat
          label={t('today.week.planned')}
          value={`${weekSessions}/${planned}`}
        />
      </div>

      <Card className="bg-gradient-surface">
        <Card.Header>
          <SectionTitle>{t('today.plan.title')}</SectionTitle>
        </Card.Header>
        <Card.Content>
          {hasPlan ? (
            <div className="flex flex-col gap-3 text-sm">
              {todayActivities.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {todayActivities.map((activity) => (
                    <span
                      key={activity}
                      className="rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent"
                    >
                      {t(`enums.activities.${activity}`)}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-muted">
                  {t('today.plan.rest')}
                </span>
              )}

              {dailyPlan && dailyPlan.routines.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {dailyPlan.routines.map((routine) => (
                    <li
                      key={routine.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm text-foreground">
                          {t(routine.titleKey)}
                        </p>
                        <span className="text-xs text-muted">
                          {t('recommendation.minutes', {
                            count: routine.estimatedMinutes,
                          })}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onPress={() => startPlanned(routine)}
                      >
                        {t('recommendation.start')}
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-muted">{t('today.plan.empty')}</p>
          )}
        </Card.Content>
      </Card>

      {todayCheckIn && !editing ? (
        <div className="flex flex-col gap-3">
          <CheckInSummary
            checkIn={todayCheckIn}
            onEdit={() => setEditing(true)}
          />
          {recommendation ? (
            <RecommendationView
              recommendation={recommendation}
              onStart={startSession}
            />
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <CheckInForm
            availableMinutesDefault={profile.preferredSessionMinutes}
            initial={todayCheckIn}
            onSubmit={(checkIn) => {
              void handleSubmit(checkIn)
            }}
            onCancel={editing ? () => setEditing(false) : undefined}
          />
          {!todayCheckIn ? (
            <Card>
              <Card.Header>
                <SectionTitle>{t('today.quick.title')}</SectionTitle>
                <Card.Description>{t('today.quick.body')}</Card.Description>
              </Card.Header>
              <Card.Content>
                <ul className="flex flex-col gap-2">
                  {quickRoutines.map((routine) => (
                    <li
                      key={routine.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/routines/${routine.id}`}
                          className="block truncate text-sm text-foreground underline-offset-2 hover:underline"
                        >
                          {localize(routine.name, locale)}
                        </Link>
                        <span className="text-xs text-muted">
                          {t('recommendation.minutes', {
                            count: routine.estimatedMinutes,
                          })}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onPress={() => startTemplate(routine)}
                      >
                        {t('recommendation.start')}
                      </Button>
                    </li>
                  ))}
                </ul>
              </Card.Content>
            </Card>
          ) : null}
        </div>
      )}

      <p className="text-center text-xs text-muted">
        {t('app.name')} · {t('app.tagline')}
      </p>
    </section>
  )
}
