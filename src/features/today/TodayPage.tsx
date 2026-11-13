import { Button, Card } from '@heroui/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { SafetyBanner } from '@/components/feedback/SafetyBanner'
import { ListRow } from '@/components/ui/ListRow'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { Tag } from '@/components/ui/Tag'
import { WaveIcon } from '@/components/ui/icons'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { exercises, programs, routines } from '@/content'
import {
  programNextStep,
  programProgress,
  programSessionsDone,
} from '@/domain/program'
import type { ProgramEnrollment } from '@/domain/program/types'
import { weeklyAdherence } from '@/domain/progress/metrics'
import { weeklyGoalProgress } from '@/domain/profile/goals'
import type {
  AppSettings,
  Restriction,
  Weekday,
  WeeklyPlan,
} from '@/domain/profile/types'
import { selectTodaySession } from '@/domain/planning/today-session'
import type { PersistedPlayer } from '@/domain/session/player'
import {
  diffRecommendations,
  recommendationSignature,
  type RecommendationChange,
} from '@/domain/recommendation/diff'
import { generateRecommendation } from '@/domain/recommendation/engine'
import { regionsForGoal } from '@/domain/recommendation/goal-regions'
import { sportCatalog, sportNameKey } from '@/domain/sports'
import type { Recommendation } from '@/domain/recommendation/types'
import {
  BASELINE_ACTIVITY_MINUTES,
  baselineCheckIn,
  checkInForDay,
} from '@/domain/session/checkin'
import type {
  ActivityKind,
  DailyCheckIn,
  SessionLog,
} from '@/domain/session/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import type { Goal } from '@/domain/shared/taxonomy'
import { useStartSession } from '@/features/player/startSession'
import { weekStartOf } from '@/features/onboarding/model'
import { useProfile } from '@/hooks/useProfile'
import { nowEpochMs } from '@/lib/time'
import { estimateRoutineMinutes } from '@/domain/routine/duration'
import { CheckInButton } from './CheckInButton'
import { RecommendationSheet } from './RecommendationSheet'
import { RecommendationView } from './RecommendationView'
import { YourRoutines } from './YourRoutines'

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

  return baselineCheckIn({
    id: BASELINE_CHECKIN_ID,
    createdAt: now.toISOString(),
    availableMinutes,
    activity: firstActivity,
    startsInMinutes: BASELINE_ACTIVITY_MINUTES,
  })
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
  const [enrollment, setEnrollment] = useState<ProgramEnrollment | undefined>(
    undefined,
  )
  const [settings, setSettings] = useState<AppSettings | undefined>(undefined)
  const [activeSession, setActiveSession] = useState<
    PersistedPlayer | undefined
  >(undefined)
  const [nowMs, setNowMs] = useState(0)
  const [minutesOverride, setMinutesOverride] = useState<number | undefined>(
    undefined,
  )
  const [focusGoal, setFocusGoal] = useState<Goal | undefined>(undefined)
  const [confirmingRecalc, setConfirmingRecalc] = useState(false)
  const [sheetMode, setSheetMode] = useState<'why' | 'alternatives' | null>(
    null,
  )
  const [adjustOpen, setAdjustOpen] = useState(false)
  const [dataLoaded, setDataLoaded] = useState(repositories === undefined)
  const [changes, setChanges] = useState<RecommendationChange | undefined>(
    undefined,
  )
  const previousRecommendationRef = useRef<
    { signature: string; recommendation: Recommendation } | undefined
  >(undefined)

  // Carga (o recarga) todos los datos que alimentan la recomendación. Se usa al
  // montar y al pulsar «Recalcular», para releer el check-in y refrescar la hora.
  const loadData = useCallback(() => {
    if (!repositories) return
    const planId = `plan-${weekStartOf(new Date(nowEpochMs()))}`
    void Promise.all([
      repositories.sessions.list().catch(() => []),
      repositories.checkIns.list().catch(() => []),
      repositories.restrictions.list().catch(() => []),
      repositories.profile.getWeeklyPlan(planId).catch(() => undefined),
      repositories.program.get().catch(() => undefined),
      repositories.settings.get().catch(() => undefined),
      repositories.activeSession.load().catch(() => undefined),
    ]).then(
      ([
        loadedSessions,
        loadedCheckIns,
        loadedRestrictions,
        loadedPlan,
        loadedEnrollment,
        loadedSettings,
        loadedActiveSession,
      ]) => {
        setSessions(loadedSessions)
        setCheckIns(loadedCheckIns)
        setRestrictions(loadedRestrictions)
        setWeeklyPlan(loadedPlan)
        setEnrollment(loadedEnrollment)
        setSettings(loadedSettings)
        setActiveSession(loadedActiveSession)
        setNowMs(nowEpochMs())
        setDataLoaded(true)
      },
    )
  }, [repositories])

  useEffect(() => {
    loadData()
  }, [loadData])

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
  const weeklyGoal = settings?.weeklyGoal ?? {
    kind: 'sessions' as const,
    target: Math.max(planned, 1),
  }
  const goalProgress = now
    ? weeklyGoalProgress(sessions, now, weeklyGoal)
    : undefined
  const ringDone = goalProgress?.done ?? weekSessions
  const ringTarget = goalProgress?.target ?? Math.max(planned, 1)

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

  // Programa activo (si lo hay): foco de la semana, siguiente rutina y regiones
  // que el programa ya trabaja (para que la recomendación diaria complemente).
  const enrolledProgram = enrollment
    ? programs.find((program) => program.id === enrollment.programId)
    : undefined
  const programState =
    enrolledProgram && enrollment
      ? programProgress(
          enrolledProgram,
          programSessionsDone(enrollment, sessions, enrolledProgram),
        )
      : undefined
  const programStep =
    enrolledProgram && programState
      ? programNextStep(enrolledProgram, programState)
      : undefined
  const programRoutine = programStep?.routineId
    ? routines.find((routine) => routine.id === programStep.routineId)
    : undefined
  const programFocus = enrolledProgram
    ? regionsForGoal(enrolledProgram.goal)
    : []

  const recommendationProfile =
    effectiveProfile && focusGoal
      ? {
          ...effectiveProfile,
          goals: [
            focusGoal,
            ...effectiveProfile.goals.filter((goal) => goal !== focusGoal),
          ],
        }
      : effectiveProfile
  const recommendationCheckIn =
    effectiveCheckIn && minutesOverride
      ? { ...effectiveCheckIn, availableMinutes: minutesOverride }
      : effectiveCheckIn

  const recommendation: Recommendation | undefined =
    recommendationCheckIn && recommendationProfile && nowMs
      ? generateRecommendation(
          {
            checkIn: recommendationCheckIn,
            profile: recommendationProfile,
            recentSessions: sessions,
            recentCheckIns: checkIns,
            restrictions,
            focusRegions: programFocus,
            now: new Date(nowMs),
          },
          { exercises, routines },
        )
      : undefined

  const todaySession = selectTodaySession({
    hasActiveSession: Boolean(activeSession),
    programRoutineId: programStep?.routineId,
    programPaused: Boolean(enrollment?.pausedAt),
    activities: activeActivities,
    hasRecommendation: Boolean(recommendation?.primary),
  })
  const programIsPrimary = todaySession.kind === 'program'
  const recommendationIsPrimary =
    todaySession.kind === 'recommended' || todaySession.kind === 'rest'

  // Registra qué cambia respecto al cálculo anterior (se muestra bajo demanda).
  useEffect(() => {
    if (!recommendation) return
    const signature = recommendationSignature(recommendation)
    const previous = previousRecommendationRef.current
    if (previous && previous.signature !== signature) {
      setChanges(diffRecommendations(previous.recommendation, recommendation))
    }
    previousRecommendationRef.current = { signature, recommendation }
  }, [recommendation])

  async function discardActiveSession() {
    await repositories?.activeSession.clear().catch(() => undefined)
    setActiveSession(undefined)
  }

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
  }

  function startSession(routine: NonNullable<Recommendation['primary']>) {
    startSource({
      templateId: routine.templateId,
      titleKey: routine.titleKey,
      items: routine.items,
    })
  }

  function startProgramRoutine(routineId: string | undefined) {
    if (!routineId) return
    const routine = routines.find((item) => item.id === routineId)
    if (!routine) return
    startSource({
      templateId: routine.id,
      titleKey: routine.name.es,
      items: routine.items,
    })
  }

  // Relee los datos (check-in, sesiones, restricciones…) y refresca la hora para
  // volver a calcular la recomendación con el estado más reciente.
  function recalculate() {
    setConfirmingRecalc(false)
    loadData()
  }

  if (!profileLoaded || !dataLoaded) return <PageSkeleton />

  if (!profile) {
    return (
      <section className="flex flex-col gap-4">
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
      {activeSession ? (
        <Card>
          <Card.Header>
            <SectionTitle>{t('today.resume.title')}</SectionTitle>
            <Card.Description>{t('today.resume.body')}</Card.Description>
          </Card.Header>
          <Card.Content className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              size="sm"
              onPress={() => void navigate('/player')}
            >
              {t('today.resume.resume')}
            </Button>
            <Button
              variant="tertiary"
              size="sm"
              onPress={() => void discardActiveSession()}
            >
              {t('today.resume.discard')}
            </Button>
          </Card.Content>
        </Card>
      ) : null}

      <header className="flex flex-col gap-3">
        <div>
          <p className="text-xs text-muted">{dateLabel}</p>
          <h1 className="mt-0.5 text-[26px] leading-tight font-semibold tracking-tight">
            {t(greetingKey)}
          </h1>
        </div>
        {activeActivities.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {activeActivities.map((activity) => (
              <Tag key={activity} tone="accent">
                {t(sportNameKey(sportCatalog, activity))}
              </Tag>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">{t('today.plan.rest')}</p>
        )}
      </header>

      {recommendation &&
      (recommendation.status !== 'ready' || recommendation.safetyMessageKey) ? (
        <SafetyBanner
          status={recommendation.status}
          messageKey={recommendation.safetyMessageKey}
        />
      ) : null}

      {programIsPrimary && programRoutine && enrolledProgram && programState ? (
        <Card>
          <Card.Header>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              {localize(enrolledProgram.title, locale)}
            </p>
            <SectionTitle>{localize(programRoutine.name, locale)}</SectionTitle>
            <Card.Description>
              {t('programs.week', {
                current: programState.week,
                total: enrolledProgram.durationWeeks,
              })}
              {' · '}
              {t('routines.minutes', {
                count: estimateRoutineMinutes(programRoutine.items),
              })}
            </Card.Description>
          </Card.Header>
          <Card.Content className="flex flex-col gap-4">
            <Button
              variant="primary"
              className="min-h-12 rounded-2xl"
              isDisabled={Boolean(enrollment?.pausedAt)}
              onPress={() => startProgramRoutine(programStep?.routineId)}
            >
              {t('programs.startNext')}
            </Button>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <Link
                to="/programs"
                className="text-sm font-medium text-muted underline-offset-4 hover:underline"
              >
                {t('today.program.manage')}
              </Link>
              {recommendation?.primary ? (
                <button
                  type="button"
                  onClick={() => setSheetMode('alternatives')}
                  className="text-sm font-medium text-muted underline-offset-4 hover:underline"
                >
                  {t('today.session.program')}
                </button>
              ) : null}
            </div>
          </Card.Content>
        </Card>
      ) : recommendation ? (
        <div className="flex flex-col gap-3">
          {!todayCheckIn ? (
            <p className="text-xs text-muted">
              {t('today.recommendation.baseHint')}
            </p>
          ) : null}

          <RecommendationView
            recommendation={recommendation}
            onStart={startSession}
            checkIn={recommendationCheckIn}
            onOpenWhy={() => setSheetMode('why')}
            onOpenAlternatives={() => setSheetMode('alternatives')}
            onAdjust={() => setAdjustOpen((current) => !current)}
            onShortSession={() => {
              setMinutesOverride(5)
              setAdjustOpen(true)
            }}
            startVariant={recommendationIsPrimary ? 'primary' : 'secondary'}
          />
          {adjustOpen ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-border p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                {t('today.adjust.title')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[5, 10, 15, 20].map((minutes) => (
                  <button
                    key={minutes}
                    type="button"
                    aria-pressed={minutesOverride === minutes}
                    onClick={() => setMinutesOverride(minutes)}
                    className={[
                      'min-h-11 rounded-full border px-3 text-xs',
                      minutesOverride === minutes
                        ? 'border-accent bg-accent-soft font-semibold text-accent'
                        : 'border-border text-muted',
                    ].join(' ')}
                  >
                    {t('today.adjust.minutes', { count: minutes })}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    'general-mobility',
                    'recovery',
                    'end-range-strength',
                  ] as Goal[]
                ).map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    aria-pressed={focusGoal === goal}
                    onClick={() =>
                      setFocusGoal((current) =>
                        current === goal ? undefined : goal,
                      )
                    }
                    className={[
                      'min-h-11 rounded-full border px-3 text-xs',
                      focusGoal === goal
                        ? 'border-accent bg-accent-soft font-semibold text-accent'
                        : 'border-border text-muted',
                    ].join(' ')}
                  >
                    {t(`enums.goals.${goal}`)}
                  </button>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setConfirmingRecalc(true)}
                  className="text-xs font-medium text-muted underline-offset-4 hover:underline"
                >
                  {t('recommendation.recalculate')}
                </button>
              </div>
            </div>
          ) : null}

          {confirmingRecalc ? (
            <Card>
              <Card.Content>
                <p className="text-sm">
                  {t('recommendation.recalculateConfirm')}
                </p>
                <div className="mt-3 flex gap-2">
                  <Button variant="primary" size="sm" onPress={recalculate}>
                    {t('recommendation.recalculateYes')}
                  </Button>
                  <Button
                    variant="tertiary"
                    size="sm"
                    onPress={() => setConfirmingRecalc(false)}
                  >
                    {t('recommendation.recalculateNo')}
                  </Button>
                </div>
              </Card.Content>
            </Card>
          ) : null}
        </div>
      ) : null}

      {recommendation ? (
        <RecommendationSheet
          isOpen={sheetMode !== null}
          mode={sheetMode ?? 'why'}
          onOpenChange={(open) => {
            if (!open) setSheetMode(null)
          }}
          recommendation={recommendation}
          onStart={startSession}
          checkIn={recommendationCheckIn}
          changes={changes}
          includePrimary={programIsPrimary}
        />
      ) : null}

      <CheckInButton
        checkIn={todayCheckIn}
        history={checkIns}
        availableMinutesDefault={profile.preferredSessionMinutes}
        onSubmit={(checkIn) => {
          void handleSubmit(checkIn)
        }}
      />

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
            {t('today.week.caption')}
          </span>
          <span className="text-xs tabular-nums text-muted">
            {ringDone}/{ringTarget}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-secondary">
          <div
            className="h-full rounded-full bg-accent"
            style={{
              width: `${Math.min(100, (ringDone / Math.max(ringTarget, 1)) * 100)}%`,
            }}
          />
        </div>
        <p className="text-xs text-muted">
          {t('today.week.sessions')}: {weekSessions} · {t('today.week.minutes')}
          : {weekMinutes}
        </p>
      </div>

      <YourRoutines />

      {enrolledProgram && programState && !programIsPrimary ? (
        <ListRow
          to="/programs"
          title={localize(enrolledProgram.title, locale)}
          meta={`${t('programs.week', {
            current: programState.week,
            total: enrolledProgram.durationWeeks,
          })} · ${
            enrollment?.pausedAt
              ? t('today.program.paused')
              : t(programState.block?.focusKey ?? 'programs.focus.maintenance')
          }`}
        />
      ) : null}

      <ListRow
        onPress={() => void navigate('/breathe')}
        variant="card"
        icon={
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-secondary text-accent">
            <WaveIcon className="h-5 w-5" />
          </span>
        }
        title={t('today.quick.breathe')}
        meta={t('pages.breathing.subtitle')}
      />
    </section>
  )
}
