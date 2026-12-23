import { useCallback, useEffect, useMemo, useState } from 'react'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import {
  gamificationSummary,
  planClaim,
  type GamificationEvent,
  type GamificationSummary,
} from '@/domain/gamification'
import type { SessionLog } from '@/domain/session/types'
import { calmLogs } from '@/domain/wellness/logs'
import type { WellnessSessionLog } from '@/domain/wellness/types'
import { nowEpochMs, nowIso } from '@/lib/time'

type GameData = {
  sessions: SessionLog[]
  calm: WellnessSessionLog[]
  events: GamificationEvent[]
  nowMs: number
}

export type Gamification = {
  /** `undefined` mientras carga. */
  summary?: GamificationSummary
  claim: (questId: string) => void
}

/** Estado del juego derivado del historial, y la recogida de misiones. */
export function useGamification(): Gamification {
  const repositories = useRepositoriesOrNull()
  const { byId } = useExerciseCatalog()
  const [data, setData] = useState<GameData | undefined>(undefined)

  useEffect(() => {
    let active = true
    void Promise.all([
      repositories?.sessions.list().catch(() => []) ?? [],
      repositories?.breathing.listSessions().catch(() => []) ?? [],
      repositories?.wellness.listSessions().catch(() => []) ?? [],
      repositories?.gamification.list().catch(() => []) ?? [],
    ]).then(([sessions, breathing, wellness, events]) => {
      if (!active) return
      setData({
        sessions,
        calm: calmLogs(breathing, wellness),
        events,
        nowMs: nowEpochMs(),
      })
    })
    return () => {
      active = false
    }
  }, [repositories])

  const summary = useMemo(
    () =>
      data &&
      gamificationSummary({
        sessions: data.sessions,
        calm: data.calm,
        events: data.events,
        now: new Date(data.nowMs),
        regionsOf: (id) => byId.get(id)?.regions ?? [],
      }),
    [data, byId],
  )

  const claim = useCallback(
    (questId: string) => {
      const quest = summary?.quests.find((item) => item.id === questId)
      const event = summary && quest && planClaim(summary.date, quest, nowIso())
      if (!event) return
      const without = (events: GamificationEvent[]) =>
        events.filter((item) => item.id !== event.id)
      setData(
        (current) =>
          current && {
            ...current,
            events: [...without(current.events), event],
          },
      )
      // Si no se pudo guardar, la misión vuelve a quedar por recoger.
      repositories?.gamification.save(event).catch(() => {
        setData(
          (current) =>
            current && { ...current, events: without(current.events) },
        )
      })
    },
    [summary, repositories],
  )

  return { summary, claim }
}
