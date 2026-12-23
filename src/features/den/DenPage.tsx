import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { ProgressTrack } from '@/components/gamification/ProgressTrack'
import { IconTile } from '@/components/ui/IconTile'
import { BoxIcon, ChartIcon, GearIcon } from '@/components/ui/icons'
import { ListRow } from '@/components/ui/ListRow'
import { ScreenHeader } from '@/components/ui/ScreenHeader'
import { SectionHeading } from '@/components/ui/SectionHeading'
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
    <section className="tone-amber flex flex-col gap-5">
      <ScreenHeader
        title={t('pages.den.title')}
        description={t('pages.den.subtitle')}
      />

      <FlokiDen game={game} onBuy={buy} onEquip={equip} />

      <Badges badges={game.achievements} />

      <section className="tone-mint panel flex flex-col gap-2 p-4">
        <SectionHeading
          action={
            <span className="font-display text-lg text-tone-text tabular-nums">
              {t('progress.goal.progress', {
                done: progress.done,
                target: progress.target,
              })}
            </span>
          }
        >
          {t('progress.goal.title')}
        </SectionHeading>
        <ProgressTrack
          label={
            goal.kind === 'sessions'
              ? t('progress.goal.kindSessions')
              : t('progress.goal.kindMinutes')
          }
          current={progress.done}
          target={progress.target}
        />
        <p className="mt-1 text-[15px] font-medium">
          {t(summary.actionKey, summary.params)}
        </p>
        <p className="text-sm text-muted">
          {t('progress.goal.streakDays', { count: streak.activeDays })} ·{' '}
          {t('progress.goal.streakWeeks', { count: streak.activeWeeks })}
        </p>
        <p className="text-sm text-muted">
          {t('floki.calmWeek', { count: calmMinutes })}
        </p>
      </section>

      <div className="flex flex-col gap-3">
        <ListRow
          variant="card"
          icon={
            <IconTile tone="glacier">
              <ChartIcon />
            </IconTile>
          }
          to="/progress"
          title={t('pages.progress.title')}
          meta={t('pages.progress.subtitle')}
        />
        <ListRow
          variant="card"
          icon={
            <IconTile tone="aurora">
              <GearIcon />
            </IconTile>
          }
          to="/settings"
          title={t('pages.settings.title')}
          meta={t('pages.settings.subtitle')}
        />
        <ListRow
          variant="card"
          icon={
            <IconTile tone="ember">
              <BoxIcon />
            </IconTile>
          }
          to="/data"
          title={t('pages.data.title')}
          meta={t('pages.data.subtitle')}
        />
      </div>
    </section>
  )
}
