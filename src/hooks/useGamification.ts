import { useCallback, useEffect, useMemo, useState } from 'react'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import {
  ARMORY,
  gamificationSummary,
  planClaim,
  planEquip,
  planPurchase,
  practiceRewards,
  type CosmeticSlot,
  type GamificationEvent,
  type GamificationSummary,
  type PracticeRewards,
} from '@/domain/gamification'
import type { SessionLog } from '@/domain/session/types'
import { calmLogs } from '@/domain/wellness/logs'
import type { WellnessSessionLog } from '@/domain/wellness/types'
import { newId } from '@/lib/id'
import { nowEpochMs, nowIso } from '@/lib/time'

type GameData = {
  sessions: SessionLog[]
  calm: WellnessSessionLog[]
  events: GamificationEvent[]
  nowMs: number
}

/** Práctica recién hecha; puede no estar guardada todavía. */
export type FreshPractice =
  | { kind: 'movement'; log: SessionLog }
  | { kind: 'calm'; log: WellnessSessionLog }

export type Gamification = {
  /** `undefined` mientras carga. */
  summary?: GamificationSummary
  /** Lo que aporta la práctica indicada. */
  rewards?: PracticeRewards
  claim: (questId: string) => void
  /** Compra y, si es un accesorio, se lo pone a Floki. */
  buy: (itemId: string) => void
  equip: (slot: CosmeticSlot, itemId?: string) => void
}

/** Sustituye por id: da igual si la práctica ya se había guardado. */
function merge<T extends { id: string }>(logs: T[], fresh?: T): T[] {
  return fresh ? [...logs.filter((log) => log.id !== fresh.id), fresh] : logs
}

/** Estado del juego derivado del historial, y las decisiones del usuario. */
export function useGamification(practice?: FreshPractice): Gamification {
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

  const input = useMemo(
    () =>
      data && {
        sessions: merge(
          data.sessions,
          practice?.kind === 'movement' ? practice.log : undefined,
        ),
        calm: merge(
          data.calm,
          practice?.kind === 'calm' ? practice.log : undefined,
        ),
        events: data.events,
        now: new Date(data.nowMs),
        regionsOf: (id: string) => byId.get(id)?.regions ?? [],
      },
    [data, byId, practice],
  )
  const summary = useMemo(() => input && gamificationSummary(input), [input])
  const practiceId = practice?.log.id
  const rewards = useMemo(
    () =>
      input && practiceId
        ? practiceRewards({ ...input, practiceId })
        : undefined,
    [input, practiceId],
  )

  /** Aplica las decisiones al momento; si no se guardan, se deshacen. */
  const commit = useCallback(
    (added: GamificationEvent[]) => {
      if (added.length === 0) return
      const ids = new Set(added.map((event) => event.id))
      let previous: GamificationEvent[] = []
      setData((current) => {
        if (!current) return current
        previous = current.events.filter((event) => ids.has(event.id))
        return {
          ...current,
          events: [
            ...current.events.filter((event) => !ids.has(event.id)),
            ...added,
          ],
        }
      })
      if (!repositories) return
      Promise.all(
        added.map((event) => repositories.gamification.save(event)),
      ).catch(() => {
        setData(
          (current) =>
            current && {
              ...current,
              events: [
                ...current.events.filter((event) => !ids.has(event.id)),
                ...previous,
              ],
            },
        )
      })
    },
    [repositories],
  )

  const claim = useCallback(
    (questId: string) => {
      const quest = summary?.quests.find((item) => item.id === questId)
      const event = summary && quest && planClaim(summary.date, quest, nowIso())
      if (event) commit([event])
    },
    [summary, commit],
  )

  const equip = useCallback(
    (slot: CosmeticSlot, itemId?: string) => {
      const event = data && planEquip(slot, itemId, data.events, nowIso())
      if (event) commit([event])
    },
    [data, commit],
  )

  const buy = useCallback(
    (itemId: string) => {
      if (!data || !summary) return
      const at = nowIso()
      const result = planPurchase({
        itemId,
        events: data.events,
        shields: summary.streak.shields,
        at,
        purchaseId: newId(),
      })
      if (!result.ok) return
      const slot = ARMORY.find((item) => item.id === itemId)?.slot
      const worn =
        slot && planEquip(slot, itemId, [...data.events, result.event], at)
      commit(worn ? [result.event, worn] : [result.event])
    },
    [data, summary, commit],
  )

  return { summary, rewards, claim, buy, equip }
}
