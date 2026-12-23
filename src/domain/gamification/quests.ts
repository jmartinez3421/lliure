import { dayKey } from '../session/checkin'
import { completedItemSeconds } from '../session/log'
import type { SessionLog } from '../session/types'
import type { WellnessSessionLog } from '../wellness/types'
import type { GamificationEvent } from './types'
import { calmMinutes, isFullSession, movementSeconds } from './xp'

type DayFacts = {
  movementMinutes: number
  fullSessions: number
  exercises: number
  rated: number
  calmMinutes: number
  calmSessions: number
}

type QuestDefinition = {
  id: string
  titleKey: string
  /** Una misión de cada grupo al día. */
  slot: 'movement' | 'calm' | 'mix'
  target: number
  /** Cristales de Escarcha. */
  reward: number
  measure: (facts: DayFacts) => number
}

/** Ninguna misión pide trabajar una zona concreta: podría ser la que duele. */
export const QUESTS: readonly QuestDefinition[] = [
  {
    id: 'move-5',
    titleKey: 'gamification.quests.move-5',
    slot: 'movement',
    target: 5,
    reward: 5,
    measure: (facts) => facts.movementMinutes,
  },
  {
    id: 'move-8',
    titleKey: 'gamification.quests.move-8',
    slot: 'movement',
    target: 8,
    reward: 5,
    measure: (facts) => facts.movementMinutes,
  },
  {
    id: 'no-skips',
    titleKey: 'gamification.quests.no-skips',
    slot: 'movement',
    target: 1,
    reward: 5,
    measure: (facts) => facts.fullSessions,
  },
  {
    id: 'calm-once',
    titleKey: 'gamification.quests.calm-once',
    slot: 'calm',
    target: 1,
    reward: 5,
    measure: (facts) => facts.calmSessions,
  },
  {
    id: 'calm-3',
    titleKey: 'gamification.quests.calm-3',
    slot: 'calm',
    target: 3,
    reward: 5,
    measure: (facts) => facts.calmMinutes,
  },
  {
    id: 'calm-5',
    titleKey: 'gamification.quests.calm-5',
    slot: 'calm',
    target: 5,
    reward: 5,
    measure: (facts) => facts.calmMinutes,
  },
  {
    id: 'balance',
    titleKey: 'gamification.quests.balance',
    slot: 'mix',
    target: 2,
    reward: 10,
    measure: (facts) =>
      Number(facts.movementMinutes > 0) + Number(facts.calmMinutes > 0),
  },
  {
    id: 'variety-4',
    titleKey: 'gamification.quests.variety-4',
    slot: 'mix',
    target: 4,
    reward: 5,
    measure: (facts) => facts.exercises,
  },
  {
    id: 'rate-session',
    titleKey: 'gamification.quests.rate-session',
    slot: 'mix',
    target: 1,
    reward: 5,
    measure: (facts) => facts.rated,
  },
]

const SLOTS = ['movement', 'calm', 'mix'] as const

/** FNV-1a: reparte bien fechas casi iguales. */
function hash(text: string): number {
  let value = 0x811c9dc5
  for (let index = 0; index < text.length; index += 1) {
    value = Math.imul(value ^ text.charCodeAt(index), 0x01000193)
  }
  return (value ^ (value >>> 15)) >>> 0
}

function factsOf(
  date: string,
  sessions: SessionLog[],
  calm: WellnessSessionLog[],
): DayFacts {
  const isDay = (log: { startedAt: string }) =>
    dayKey(new Date(log.startedAt)) === date
  const moved = sessions.filter(
    (session) => isDay(session) && movementSeconds(session) > 0,
  )
  const calmed = calm.filter((log) => isDay(log) && calmMinutes(log) > 0)
  const seconds = moved.reduce((sum, log) => sum + movementSeconds(log), 0)
  return {
    movementMinutes: Math.floor(seconds / 60),
    fullSessions: moved.filter(isFullSession).length,
    exercises: new Set(
      moved.flatMap((session) =>
        session.completedItems
          .filter((item) => completedItemSeconds(item) > 0)
          .map((item) => item.exerciseId),
      ),
    ).size,
    rated: moved.filter((session) => session.usefulness !== undefined).length,
    calmMinutes: Math.floor(
      calmed.reduce((sum, log) => sum + calmMinutes(log), 0),
    ),
    calmSessions: calmed.length,
  }
}

export type QuestProgress = {
  id: string
  titleKey: string
  target: number
  reward: number
  current: number
}

/** Las tres misiones de un día local (`YYYY-MM-DD`) y su avance. */
export function dailyQuests(
  date: string,
  sessions: SessionLog[],
  calm: WellnessSessionLog[],
): QuestProgress[] {
  const facts = factsOf(date, sessions, calm)
  return SLOTS.map((slot) => {
    const pool = QUESTS.filter((quest) => quest.slot === slot)
    const quest = pool[hash(`${date}:${slot}`) % pool.length]!
    return {
      id: quest.id,
      titleKey: quest.titleKey,
      target: quest.target,
      reward: quest.reward,
      current: Math.min(quest.target, quest.measure(facts)),
    }
  })
}

export type DailyQuest = QuestProgress & {
  status: 'active' | 'claimable' | 'claimed'
}

const claimId = (date: string, questId: string) => `quest:${date}:${questId}`

export function withStatus(
  date: string,
  quest: QuestProgress,
  events: GamificationEvent[],
): DailyQuest {
  const claimed = events.some((event) => event.id === claimId(date, quest.id))
  return {
    ...quest,
    status: claimed
      ? 'claimed'
      : quest.current >= quest.target
        ? 'claimable'
        : 'active',
  }
}

/** Recogida de una misión; `undefined` si no está lista o ya se recogió. */
export function planClaim(
  date: string,
  quest: DailyQuest,
  at: string,
): GamificationEvent | undefined {
  if (quest.status !== 'claimable') return undefined
  return {
    id: claimId(date, quest.id),
    kind: 'quest',
    at,
    crystals: quest.reward,
  }
}
