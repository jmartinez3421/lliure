import { Card } from '@heroui/react'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { exercises } from '@/content'
import type { AssessmentResult } from '@/domain/assessment/types'
import {
  minutesByMethod,
  minutesByRegion,
  postSessionAverages,
  sessionMinutes,
  totalMinutes,
  weeklyAdherence,
} from '@/domain/progress/metrics'
import type { DailyCheckIn, SessionLog } from '@/domain/session/types'
import { useProfile } from '@/hooks/useProfile'
import { AssessmentSection } from './AssessmentSection'
import { CheckInSection } from './CheckInSection'
import { FollowUpSection } from './FollowUpSection'

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gradient-surface rounded-md border border-border p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="text-xl font-semibold tabular-nums">{value}</p>
    </div>
  )
}

function Bar({
  label,
  value,
  max,
  suffix,
}: {
  label: string
  value: number
  max: number
  suffix: string
}) {
  const width = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <li className="flex items-center gap-2 text-xs">
      <span className="w-32 shrink-0 text-muted">{label}</span>
      <span className="h-2 flex-1 rounded bg-surface-secondary">
        <span
          className="block h-2 rounded bg-accent"
          style={{ width: `${width}%` }}
        />
      </span>
      <span className="w-16 text-right tabular-nums text-muted">
        {value} {suffix}
      </span>
    </li>
  )
}

export function ProgressPage() {
  const { t } = useTranslation()
  const repositories = useRepositoriesOrNull()
  const { profile } = useProfile()
  const [sessions, setSessions] = useState<SessionLog[]>([])
  const [assessments, setAssessments] = useState<AssessmentResult[]>([])
  const [checkIns, setCheckIns] = useState<DailyCheckIn[]>([])
  const [nowMs, setNowMs] = useState(0)
  const [loaded, setLoaded] = useState(repositories === undefined)

  const refresh = useCallback(() => {
    if (!repositories) return
    Promise.all([
      repositories.sessions.list().catch(() => []),
      repositories.assessments.list().catch(() => []),
      repositories.checkIns.list().catch(() => []),
    ]).then(([loadedSessions, loadedAssessments, loadedCheckIns]) => {
      setSessions(loadedSessions)
      setAssessments(loadedAssessments)
      setCheckIns(loadedCheckIns)
      setNowMs(Date.now())
      setLoaded(true)
    })
  }, [repositories])

  useEffect(() => {
    refresh()
  }, [refresh])

  const regionMinutes = useMemo(
    () => minutesByRegion(sessions, exercises),
    [sessions],
  )
  const methodMinutes = useMemo(
    () => minutesByMethod(sessions, exercises),
    [sessions],
  )
  const weeks = useMemo(
    () => weeklyAdherence(sessions, new Date(nowMs), 4),
    [sessions, nowMs],
  )
  const averages = useMemo(() => postSessionAverages(sessions), [sessions])
  const total = useMemo(() => totalMinutes(sessions), [sessions])

  const thisWeek = weeks[weeks.length - 1]
  const planned = profile?.trainingDays.length ?? 0

  async function removeSession(id: string) {
    if (!repositories) return
    await repositories.sessions.remove(id).catch(() => undefined)
    void refresh()
  }

  if (!loaded) return null

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{t('pages.progress.title')}</h1>
        <p className="text-sm text-muted">{t('pages.progress.subtitle')}</p>
      </div>

      <p className="text-xs text-muted">{t('progress.disclaimer')}</p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Metric
          label={t('progress.summary.sessions')}
          value={String(averages.count)}
        />
        <Metric label={t('progress.summary.minutes')} value={String(total)} />
        <Metric
          label={t('progress.summary.thisWeek')}
          value={`${thisWeek?.sessions ?? 0} / ${planned}`}
        />
        <Metric
          label={t('progress.summary.avgPain')}
          value={
            averages.avgPain !== undefined ? String(averages.avgPain) : '—'
          }
        />
      </div>

      <CheckInSection checkIns={checkIns} nowMs={nowMs} />

      <Card>
        <Card.Header>
          <SectionTitle>{t('progress.byRegion')}</SectionTitle>
        </Card.Header>
        <Card.Content>
          {regionMinutes.length === 0 ? (
            <p className="text-sm text-muted">{t('progress.sessions.empty')}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {regionMinutes.map((item) => (
                <Bar
                  key={item.region}
                  label={t(`enums.regions.${item.region}`)}
                  value={item.minutes}
                  max={regionMinutes[0]?.minutes ?? 1}
                  suffix={t('progress.minutesShort')}
                />
              ))}
            </ul>
          )}
        </Card.Content>
      </Card>

      <Card>
        <Card.Header>
          <SectionTitle>{t('progress.byMethod')}</SectionTitle>
        </Card.Header>
        <Card.Content>
          {methodMinutes.length === 0 ? (
            <p className="text-sm text-muted">{t('progress.sessions.empty')}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {methodMinutes.map((item) => (
                <Bar
                  key={item.method}
                  label={t(`enums.methods.${item.method}`)}
                  value={item.minutes}
                  max={methodMinutes[0]?.minutes ?? 1}
                  suffix={t('progress.minutesShort')}
                />
              ))}
            </ul>
          )}
        </Card.Content>
      </Card>

      <AssessmentSection
        results={assessments}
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

      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">{t('progress.sessions.title')}</h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-muted">{t('progress.sessions.empty')}</p>
        ) : (
          <ul className="flex flex-col gap-1 text-sm">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="flex items-center justify-between gap-2"
              >
                <span className="text-muted">
                  {session.completedAt
                    ? new Date(session.completedAt).toLocaleDateString()
                    : session.id}{' '}
                  ·{' '}
                  {t('progress.sessions.minutes', {
                    count: sessionMinutes(session),
                  })}
                </span>
                <button
                  type="button"
                  onClick={() => void removeSession(session.id)}
                  className="rounded border border-field-border px-2 py-0.5 text-xs"
                >
                  {t('progress.sessions.delete')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
