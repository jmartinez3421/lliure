import { Button, Card } from '@heroui/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { ProgressRing } from '@/components/charts/ProgressRing'
import { ConfirmActionDialog } from '@/components/ui/ConfirmActionDialog'
import { ScreenHeader } from '@/components/ui/ScreenHeader'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { PageSkeleton } from '@/components/ui/Skeleton'
import type { AssessmentResult } from '@/domain/assessment/types'
import { calmLogs } from '@/domain/wellness/logs'
import type { WellnessSessionLog } from '@/domain/wellness/types'
import {
  DEFAULT_WEEKLY_GOAL,
  activityStreak,
  suggestDurationAdjustment,
  weeklyGoalProgress,
  weeklySummary,
} from '@/domain/profile/goals'
import type { AppSettings } from '@/domain/profile/types'
import {
  postSessionAverages,
  progressInsights,
  sessionCompletionSummary,
  sessionMinutes,
  totalMinutes,
  weeklyAdherence,
} from '@/domain/progress/metrics'
import type { DailyCheckIn, SessionLog } from '@/domain/session/types'
import { suggestedAssessmentIds, sportCatalog } from '@/domain/sports'
import { CalmEvolution } from '@/features/wellness/CalmEvolution'
import { EmptyState } from '@/components/feedback/EmptyState'
import { useProfile } from '@/hooks/useProfile'
import { AssessmentSection } from './AssessmentSection'
import { FollowUpSection } from './FollowUpSection'
import { ProgressionSection } from './ProgressionSection'
import { TrendsSection } from './TrendsSection'

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <p className="font-display text-2xl leading-tight tabular-nums">
        {value}
      </p>
      <p className="text-xs font-medium">{label}</p>
    </div>
  )
}

export function ProgressPage() {
  const { t } = useTranslation()
  const repositories = useRepositoriesOrNull()
  const { profile } = useProfile()
  const [sessions, setSessions] = useState<SessionLog[]>([])
  const [calmSessions, setCalmSessions] = useState<WellnessSessionLog[]>([])
  const [assessments, setAssessments] = useState<AssessmentResult[]>([])
  const [checkIns, setCheckIns] = useState<DailyCheckIn[]>([])
  const [nowMs, setNowMs] = useState(0)
  const [loaded, setLoaded] = useState(repositories === undefined)
  const [historyLimit, setHistoryLimit] = useState(10)
  const [pendingSessionId, setPendingSessionId] = useState<string | null>(null)
  const [settings, setSettings] = useState<AppSettings | undefined>(undefined)

  const refresh = useCallback(() => {
    if (!repositories) return
    Promise.all([
      repositories.sessions.list().catch(() => []),
      repositories.assessments.list().catch(() => []),
      repositories.checkIns.list().catch(() => []),
      repositories.breathing.listSessions().catch(() => []),
      repositories.wellness.listSessions().catch(() => []),
      repositories.settings.get().catch(() => undefined),
    ]).then(
      ([
        loadedSessions,
        loadedAssessments,
        loadedCheckIns,
        loadedBreathing,
        loadedWellness,
        loadedSettings,
      ]) => {
        setSessions(loadedSessions)
        setAssessments(loadedAssessments)
        setCheckIns(loadedCheckIns)
        setCalmSessions(calmLogs(loadedBreathing, loadedWellness))
        setSettings(loadedSettings)
        setNowMs(Date.now())
        setLoaded(true)
      },
    )
  }, [repositories])

  useEffect(() => {
    refresh()
  }, [refresh])

  const weeks = useMemo(
    () => weeklyAdherence(sessions, new Date(nowMs), 4),
    [sessions, nowMs],
  )
  const averages = useMemo(() => postSessionAverages(sessions), [sessions])
  const total = useMemo(() => totalMinutes(sessions), [sessions])

  const insights = useMemo(
    () => progressInsights(sessions, new Date(nowMs)),
    [sessions, nowMs],
  )

  const goal = useMemo(
    () => settings?.weeklyGoal ?? DEFAULT_WEEKLY_GOAL,
    [settings],
  )
  const goalProgress = useMemo(
    () => weeklyGoalProgress(sessions, new Date(nowMs), goal),
    [sessions, nowMs, goal],
  )
  const streak = useMemo(
    () => activityStreak(sessions, new Date(nowMs)),
    [sessions, nowMs],
  )
  const summary = useMemo(
    () => weeklySummary(sessions, new Date(nowMs), goal),
    [sessions, nowMs, goal],
  )
  const adjustment = useMemo(
    () =>
      suggestDurationAdjustment(
        sessions,
        new Date(nowMs),
        profile?.preferredSessionMinutes ?? 15,
      ),
    [sessions, nowMs, profile],
  )

  const thisWeek = weeks[weeks.length - 1]
  const planned = profile?.trainingDays.length || DEFAULT_WEEKLY_GOAL.target
  const weekSessions = thisWeek?.sessions ?? 0

  async function removeSession(id: string) {
    if (!repositories) return
    await repositories.sessions.remove(id).catch(() => undefined)
    void refresh()
  }

  if (!loaded) return <PageSkeleton />

  return (
    <section className="tone-glacier flex flex-col gap-5">
      <ScreenHeader
        title={t('pages.progress.title')}
        description={t('pages.progress.subtitle')}
        backTo="/den"
      />

      <section className="tone-glacier block-tone flex flex-col items-center gap-4 p-5">
        <ProgressRing
          value={weekSessions}
          max={Math.max(planned, 1)}
          size={148}
          centerLabel={`${weekSessions}/${planned}`}
          caption={t('progress.summary.thisWeek')}
          ariaLabel={`${t('progress.summary.thisWeek')}: ${weekSessions} / ${planned}`}
        />
        <div className="grid w-full grid-cols-3 gap-2 rounded-3xl bg-tone-paper p-3 text-tone-deep">
          <Stat
            label={t('progress.summary.sessions')}
            value={String(averages.count)}
          />
          <Stat label={t('progress.summary.minutes')} value={String(total)} />
          <Stat
            label={t('progress.summary.avgPain')}
            value={
              averages.avgPain !== undefined ? String(averages.avgPain) : '—'
            }
          />
        </div>
      </section>

      <Card>
        <Card.Header>
          <SectionTitle>{t('progress.goal.title')}</SectionTitle>
        </Card.Header>
        <Card.Content className="flex flex-col gap-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted">
              {goal.kind === 'sessions'
                ? t('progress.goal.kindSessions')
                : t('progress.goal.kindMinutes')}
            </span>
            <span className="tabular-nums">
              {t('progress.goal.progress', {
                done: goalProgress.done,
                target: goalProgress.target,
              })}
            </span>
          </div>
          <p className="text-xs text-muted">
            {t(summary.actionKey, summary.params)}
          </p>
          <p className="text-xs text-muted">
            {t('progress.goal.streakDays', { count: streak.activeDays })} ·{' '}
            {t('progress.goal.streakWeeks', { count: streak.activeWeeks })}
          </p>
          {adjustment ? (
            <p className="text-xs text-warning">
              {t(adjustment.reasonKey, {
                minutes: adjustment.suggestedMinutes,
              })}
            </p>
          ) : null}
        </Card.Content>
      </Card>

      <p className="text-xs text-muted">{t('progress.disclaimer')}</p>

      {insights.length > 0 ? (
        <Card>
          <Card.Header>
            <SectionTitle>{t('progress.insights.title')}</SectionTitle>
          </Card.Header>
          <Card.Content>
            <ul className="flex flex-col gap-1 text-sm text-muted">
              {insights.map((insight) => (
                <li key={insight.key}>· {t(insight.key, insight.params)}</li>
              ))}
            </ul>
          </Card.Content>
        </Card>
      ) : null}

      <TrendsSection sessions={sessions} checkIns={checkIns} nowMs={nowMs} />

      <CalmEvolution sessions={calmSessions} nowMs={nowMs} />

      <ProgressionSection sessions={sessions} />

      <AssessmentSection
        results={assessments}
        suggestedIds={suggestedAssessmentIds(
          sportCatalog,
          profile?.sports ?? [],
        )}
        onChanged={() => {
          refresh()
        }}
      />

      <FollowUpSection
        sessions={sessions}
        nowMs={nowMs}
        onChanged={() => {
          refresh()
        }}
      />

      <Card>
        <Card.Header>
          <SectionTitle>{t('progress.sessions.title')}</SectionTitle>
        </Card.Header>
        <Card.Content>
          {sessions.length === 0 ? (
            <EmptyState message={t('progress.sessions.empty')} />
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {sessions.slice(0, historyLimit).map((session) => {
                const summary = sessionCompletionSummary(session)
                const incomplete =
                  summary.partial + summary.skipped + summary.substituted > 0
                return (
                  <li
                    key={session.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-2 text-muted">
                      {session.completedAt
                        ? new Date(session.completedAt).toLocaleDateString()
                        : session.id}{' '}
                      ·{' '}
                      {t('progress.sessions.minutes', {
                        count: sessionMinutes(session),
                      })}
                      {incomplete ? (
                        <span className="rounded-full bg-surface-secondary px-2 py-0.5 text-xs">
                          {t('progress.sessions.partial', {
                            completed: summary.completed,
                            total: summary.total,
                          })}
                        </span>
                      ) : null}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPendingSessionId(session.id)}
                      className="min-h-11 px-2 text-sm font-semibold text-danger"
                    >
                      {t('progress.sessions.delete')}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {sessions.length > historyLimit ? (
            <Button
              size="sm"
              variant="tertiary"
              className="mt-2"
              onPress={() => setHistoryLimit((current) => current + 10)}
            >
              {t('progress.sessions.showMore', {
                count: sessions.length - historyLimit,
              })}
            </Button>
          ) : null}
        </Card.Content>
      </Card>

      <ConfirmActionDialog
        isOpen={pendingSessionId !== null}
        onOpenChange={(open) => {
          if (!open) setPendingSessionId(null)
        }}
        title={t('progress.sessions.deleteTitle')}
        message={t('progress.sessions.deleteWarning')}
        confirmLabel={t('progress.sessions.delete')}
        onConfirm={async () => {
          if (pendingSessionId) await removeSession(pendingSessionId)
        }}
      />
    </section>
  )
}
