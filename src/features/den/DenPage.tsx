import { Card } from '@heroui/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { ListRow } from '@/components/ui/ListRow'
import { ScreenHeader } from '@/components/ui/ScreenHeader'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { PageSkeleton } from '@/components/ui/Skeleton'
import {
  DEFAULT_WEEKLY_GOAL,
  activityStreak,
  weeklyGoalProgress,
  weeklySummary,
} from '@/domain/profile/goals'
import type { AppSettings } from '@/domain/profile/types'
import type { SessionLog } from '@/domain/session/types'
import {
  breathingSeries,
  breathingWindow,
  breathingWindowTotal,
} from '@/domain/breathing'
import { calmLogs } from '@/domain/wellness/logs'
import type { WellnessSessionLog } from '@/domain/wellness/types'
import { useGamification } from '@/hooks/useGamification'
import { nowEpochMs } from '@/lib/time'
import { Badges } from './Badges'
import { FlokiDen } from './FlokiDen'

type DenData = {
  calm: WellnessSessionLog[]
  sessions: SessionLog[]
  settings?: AppSettings
  nowMs: number
}

/** Guarida: Floki, armería, insignias, semana y acceso a ajustes y datos. */
export function DenPage() {
  const { t } = useTranslation()
  const repositories = useRepositoriesOrNull()
  const { summary: game, buy, equip } = useGamification()
  const [data, setData] = useState<DenData | undefined>(undefined)

  useEffect(() => {
    let active = true
    void Promise.all([
      repositories?.sessions.list().catch(() => []) ?? [],
      repositories?.settings.get().catch(() => undefined),
      repositories?.breathing.listSessions().catch(() => []) ?? [],
      repositories?.wellness.listSessions().catch(() => []) ?? [],
    ]).then(([sessions, settings, breathing, wellness]) => {
      if (!active) return
      setData({
        sessions,
        settings,
        calm: calmLogs(breathing, wellness),
        nowMs: nowEpochMs(),
      })
    })
    return () => {
      active = false
    }
  }, [repositories])

  if (!data || !game) return <PageSkeleton />

  const now = new Date(data.nowMs)
  const goal = data.settings?.weeklyGoal ?? DEFAULT_WEEKLY_GOAL
  const progress = weeklyGoalProgress(data.sessions, now, goal)
  const summary = weeklySummary(data.sessions, now, goal)
  const { start, end } = breathingWindow(now, '7', 0)
  const calmMinutes = breathingWindowTotal(
    breathingSeries(data.calm, start, end),
  )
  const streak = activityStreak(data.sessions, now)

  return (
    <section className="flex flex-col gap-5">
      <ScreenHeader
        title={t('pages.den.title')}
        description={t('pages.den.subtitle')}
      />

      <FlokiDen game={game} onBuy={buy} onEquip={equip} />

      <Badges badges={game.achievements} />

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
                done: progress.done,
                target: progress.target,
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
          <p className="text-xs text-muted">
            {t('floki.calmWeek', { count: calmMinutes })}
          </p>
        </Card.Content>
      </Card>

      <div>
        <ListRow
          to="/progress"
          title={t('pages.progress.title')}
          meta={t('pages.progress.subtitle')}
        />
        <ListRow
          to="/settings"
          title={t('pages.settings.title')}
          meta={t('pages.settings.subtitle')}
        />
        <ListRow
          to="/data"
          title={t('pages.data.title')}
          meta={t('pages.data.subtitle')}
        />
      </div>
    </section>
  )
}
