import { Button } from '@heroui/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { TactileButton } from '@/components/gamification/TactileButton'
import { TopStatsBar } from '@/components/gamification/TopStatsBar'
import { TrailStep } from '@/components/gamification/TrailStep'
import { WeekTrail } from '@/components/gamification/WeekTrail'
import { FlokiIdle } from '@/components/mascot/FlokiIdle'
import { TundraScene } from '@/components/mascot/TundraScene'
import { SafetyBanner } from '@/components/feedback/SafetyBanner'
import { ConfirmActionDialog } from '@/components/ui/ConfirmActionDialog'
import { IconTile } from '@/components/ui/IconTile'
import {
  BoltIcon,
  LotusIcon,
  MatIcon,
  PlayIcon,
  StarIcon,
  TargetIcon,
} from '@/components/ui/icons'
import { ListRow } from '@/components/ui/ListRow'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ScreenHeader } from '@/components/ui/ScreenHeader'
import { goalTone } from '@/components/ui/tones'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { exercises, programs, routines } from '@/content'
import {
  programNextStep,
  programProgress,
  programSessionsDone,
} from '@/domain/program'
import type { ProgramEnrollment } from '@/domain/program/types'
import { estimatedXp, flokiLine, suggestCalm } from '@/domain/gamification'
import { moodOf } from '@/domain/session/quick-checkin'
import { weeklyAdherence } from '@/domain/progress/metrics'
import {
  DEFAULT_WEEKLY_GOAL,
  weekTrail,
  weeklyGoalProgress,
} from '@/domain/profile/goals'
import { hasTrainingSchedule } from '@/domain/profile/schedule'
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
import { stretchedOn } from '@/domain/recommendation/dose'
import { DEFAULT_RECOMMENDATION_POLICY as policy } from '@/domain/recommendation/policy'
import type { ThemeId } from '@/domain/recommendation/themes'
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
import { useStartSession } from '@/features/player/startSession'
import { weekStartOf } from '@/features/onboarding/model'
import { useGamification } from '@/hooks/useGamification'
import { useProfile } from '@/hooks/useProfile'
import { nowEpochMs } from '@/lib/time'
import { estimateRoutineMinutes } from '@/domain/routine/duration'
import { RecommendationSheet } from './RecommendationSheet'
import { RecommendationView } from './RecommendationView'
import { AdjustDrawer } from './AdjustDrawer'
import { CalmCard } from './CalmCard'
import { FlokiStage } from './FlokiStage'
import { DailyQuests } from './DailyQuests'
import { QuickCheckIn } from './QuickCheckIn'
import { SessionCard } from './SessionCard'
import { StretchCard } from './StretchCard'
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
  const { summary: game, claim } = useGamification()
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
  const [focusTheme, setFocusTheme] = useState<ThemeId | undefined>(undefined)
  const [stretchMinutes, setStretchMinutes] = useState(policy.stretchMinutes)
  const [sheetMode, setSheetMode] = useState<'why' | 'alternatives' | null>(
    null,
  )
  const [adjustOpen, setAdjustOpen] = useState(false)
  const [dataLoaded, setDataLoaded] = useState(repositories === undefined)
  const [changes, setChanges] = useState<RecommendationChange | undefined>(
    undefined,
  )
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)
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
  const planned = profile?.trainingDays.length || DEFAULT_WEEKLY_GOAL.target
  const weeklyGoal = settings?.weeklyGoal ?? {
    kind: 'sessions' as const,
    target: planned,
  }
  const goalProgress = now
    ? weeklyGoalProgress(sessions, now, weeklyGoal)
    : undefined
  const ringDone = goalProgress?.done ?? weekSessions
  const ringTarget = goalProgress?.target ?? planned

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
          // De noche, el deporte de la agenda ya ha pasado: toca estirar.
          hour >= policy.nightHourStart ? undefined : activeActivities[0],
          profile.preferredSessionMinutes,
          now,
        )
      : undefined

  const hasSchedule = profile ? hasTrainingSchedule(profile) : false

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

  // Lo elegido en «Ajustar» manda: sin esto, pedir 20 min con una preferencia
  // de 10 seguía dando 10.
  const recommendationProfile =
    profile && minutesOverride
      ? { ...profile, preferredSessionMinutes: minutesOverride }
      : profile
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
            focusTheme,
            stretchMinutes,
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

  // Primero el estado: dos toques seguidos deben reutilizar el mismo registro.
  async function handleSubmit(checkIn: DailyCheckIn) {
    setCheckIns((current) => [
      ...current.filter((item) => item.id !== checkIn.id),
      checkIn,
    ])
    if (repositories) {
      try {
        await repositories.checkIns.save(checkIn)
      } catch {
        // Sin persistencia: ya se muestra; seguimos mostrando la recomendación.
      }
    }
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

  // Vuelve a la duración y el foco de partida.
  function resetAdjust() {
    setMinutesOverride(undefined)
    setFocusTheme(undefined)
  }

  // Relee los datos (check-in, sesiones, restricciones…) y refresca la hora para
  // volver a calcular la recomendación con el estado más reciente.
  function recalculate() {
    setAdjustOpen(false)
    loadData()
  }

  if (!profileLoaded || !dataLoaded || !game) return <PageSkeleton />

  if (!profile) {
    return (
      <section className="flex flex-col gap-5">
        <ScreenHeader
          title={t('pages.today.title')}
          description={t('pages.today.subtitle')}
        />
        <div className="tone-mint block-tone relative flex flex-col items-center gap-3 overflow-hidden p-5 text-center">
          <TundraScene />
          <FlokiIdle className="relative w-48" />
          <p className="relative text-lg font-medium">
            {t('today.noProfile.body')}
          </p>
          <TactileButton
            variant="primary"
            className="relative w-full"
            onPress={() => {
              void navigate('/onboarding')
            }}
          >
            {t('onboarding.start')}
          </TactileButton>
        </div>
      </section>
    )
  }

  const mood = todayCheckIn && moodOf(todayCheckIn)
  const hurting =
    recommendation?.status === 'stop' ||
    (todayCheckIn !== undefined &&
      (todayCheckIn.pain > 0 || todayCheckIn.painRegions.length > 0))
  // Con molestias no se empuja: el color también baja el tono.
  const sessionTone =
    hurting || recommendation?.status !== 'ready' ? 'glacier' : 'ember'
  const stretchTone = sessionTone === 'glacier' ? 'glacier' : 'mint'
  const line = flokiLine({
    date: game.date,
    hour,
    hurting,
    mood,
    movedToday: game.today.movement,
    calmToday: game.today.calm,
    xp: game.xp,
    streak: game.streak,
  })
  const calm = suggestCalm({ hour, movedToday: game.today.movement, mood })

  return (
    <section className="flex flex-col gap-5">
      {activeSession ? (
        <section className="tone-glacier block-tone flex flex-col gap-3 p-4">
          <div>
            <h2 className="text-xl leading-tight">{t('today.resume.title')}</h2>
            <p className="text-[15px]">{t('today.resume.body')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onPress={() => void navigate('/player')}>
              {t('today.resume.resume')}
            </Button>
            <Button
              variant="tertiary"
              onPress={() => setConfirmingDiscard(true)}
            >
              {t('today.resume.discard')}
            </Button>
          </div>
        </section>
      ) : null}

      <TopStatsBar
        streakDays={game.streak.days}
        shields={game.streak.shields}
        crystals={game.crystals}
        level={game.level.level}
      />

      <FlokiStage
        title={t(greetingKey)}
        date={dateLabel}
        hour={hour}
        line={line}
        outfit={game.equipped}
      >
        {activeActivities.length > 0 ? (
          <p className="mt-1 text-sm font-semibold">
            {activeActivities
              .map((activity) => t(sportNameKey(sportCatalog, activity)))
              .join(' · ')}
          </p>
        ) : hasSchedule ? (
          <p className="mt-1 text-sm font-semibold">{t('today.plan.rest')}</p>
        ) : null}
      </FlokiStage>

      <QuickCheckIn
        checkIn={todayCheckIn}
        history={checkIns}
        availableMinutesDefault={profile.preferredSessionMinutes}
        onSubmit={(checkIn) => {
          void handleSubmit(checkIn)
        }}
      />

      {recommendation &&
      (recommendation.status !== 'ready' || recommendation.safetyMessageKey) ? (
        <SafetyBanner
          status={recommendation.status}
          messageKey={recommendation.safetyMessageKey}
        />
      ) : null}

      <div className="flex flex-col">
        <TrailStep
          first
          tone={sessionTone}
          icon={<BoltIcon />}
          done={game.today.movement}
        >
          {programIsPrimary &&
          programRoutine &&
          enrolledProgram &&
          programState ? (
            <SessionCard
              tone={sessionTone}
              kicker={localize(enrolledProgram.title, locale)}
              title={localize(programRoutine.name, locale)}
              meta={[
                t('programs.week', {
                  current: programState.week,
                  total: enrolledProgram.durationWeeks,
                }),
                t('routines.minutes', {
                  count: estimateRoutineMinutes(programRoutine.items),
                }),
                t('floki.xp', {
                  value: estimatedXp(
                    estimateRoutineMinutes(programRoutine.items),
                  ),
                }),
              ].join(' · ')}
            >
              <TactileButton
                variant="primary"
                className="w-full"
                isDisabled={Boolean(enrollment?.pausedAt)}
                onPress={() => startProgramRoutine(programStep?.routineId)}
              >
                <PlayIcon />
                {t('programs.startNext')}
              </TactileButton>
              <div className="flex flex-wrap items-center justify-center gap-x-4">
                <Link
                  to="/explore?tab=programs"
                  className="flex min-h-11 items-center text-sm font-semibold underline underline-offset-4"
                >
                  {t('today.program.manage')}
                </Link>
                {recommendation?.primary ? (
                  <button
                    type="button"
                    onClick={() => setSheetMode('alternatives')}
                    className="flex min-h-11 items-center text-sm font-semibold underline underline-offset-4"
                  >
                    {t('today.session.program')}
                  </button>
                ) : null}
              </div>
            </SessionCard>
          ) : recommendation ? (
            <div className="flex flex-col gap-3">
              <RecommendationView
                recommendation={recommendation}
                tone={sessionTone}
                onStart={startSession}
                checkIn={recommendationCheckIn}
                onOpenWhy={() => setSheetMode('why')}
                onOpenAlternatives={() => setSheetMode('alternatives')}
                onAdjust={() => setAdjustOpen(true)}
                startVariant={recommendationIsPrimary ? 'primary' : 'secondary'}
              />

              <AdjustDrawer
                isOpen={adjustOpen}
                onOpenChange={setAdjustOpen}
                minutes={minutesOverride}
                onMinutesChange={setMinutesOverride}
                focusTheme={focusTheme}
                onFocusThemeChange={setFocusTheme}
                onReset={resetAdjust}
                onRecalculate={recalculate}
                result={
                  recommendation.primary
                    ? {
                        minutes: recommendation.primary.estimatedMinutes,
                        exercises: recommendation.primary.items.filter(
                          (item) => item.kind === 'exercise',
                        ).length,
                      }
                    : undefined
                }
              />
            </div>
          ) : null}
        </TrailStep>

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

        {recommendation?.stretch ? (
          <TrailStep
            tone={stretchTone}
            icon={<MatIcon />}
            done={now ? stretchedOn(sessions, exercises, now) : false}
          >
            <StretchCard
              routine={recommendation.stretch}
              tone={stretchTone}
              minutes={stretchMinutes}
              onMinutesChange={setStretchMinutes}
              onStart={startSession}
              sportName={
                recommendation.stretchAfterSport &&
                recommendationCheckIn?.nextActivity
                  ? t(
                      sportNameKey(
                        sportCatalog,
                        recommendationCheckIn.nextActivity.kind,
                      ),
                    )
                  : undefined
              }
            />
          </TrailStep>
        ) : null}

        <TrailStep tone="aurora" icon={<LotusIcon />} done={game.today.calm}>
          <CalmCard suggestion={calm} />
        </TrailStep>

        <TrailStep
          tone="amber"
          icon={<StarIcon />}
          done={game.quests.every((quest) => quest.status === 'claimed')}
        >
          <DailyQuests quests={game.quests} onClaim={claim} />
        </TrailStep>
      </div>

      <section className="panel flex flex-col gap-3 p-4">
        <SectionHeading
          action={
            <span className="font-display text-lg text-accent tabular-nums">
              {ringDone}/{ringTarget}
            </span>
          }
        >
          {t('today.week.title')}
        </SectionHeading>
        {now ? <WeekTrail days={weekTrail(sessions, now)} /> : null}
        <p className="text-sm text-muted">
          {t('today.week.sessions')}: {weekSessions} · {t('today.week.minutes')}
          : {weekMinutes}
        </p>
      </section>

      <YourRoutines />

      {enrolledProgram && programState && !programIsPrimary ? (
        <ListRow
          variant="card"
          icon={
            <IconTile tone={goalTone(enrolledProgram.goal)}>
              <TargetIcon />
            </IconTile>
          }
          to="/explore?tab=programs"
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

      <ConfirmActionDialog
        isOpen={confirmingDiscard}
        onOpenChange={setConfirmingDiscard}
        title={t('today.resume.discardTitle')}
        message={t('today.resume.discardWarning')}
        confirmLabel={t('today.resume.discard')}
        onConfirm={discardActiveSession}
      />
    </section>
  )
}
