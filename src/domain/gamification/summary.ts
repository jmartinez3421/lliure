import { dayKey } from '../session/checkin'
import type { SessionLog } from '../session/types'
import type { WellnessSessionLog } from '../wellness/types'
import {
  achievementStats,
  evaluateAchievements,
  type AchievementProgress,
} from './achievements'
import { SHIELD_ID, crystalBalance, equippedItems, ownedItems } from './armory'
import { levelForXp, type LevelProgress } from './levels'
import { dailyQuests, withStatus, type DailyQuest } from './quests'
import { protectedStreak, type ProtectedStreak } from './streaks'
import type { CosmeticSlot, GamificationEvent, RegionsOf } from './types'
import { xpByDay } from './xp'

export type GamificationInput = {
  sessions: SessionLog[]
  calm: WellnessSessionLog[]
  events: GamificationEvent[]
  now: Date
  regionsOf: RegionsOf
}

export type GamificationSummary = {
  /** Día local al que pertenecen las misiones. */
  date: string
  /** Qué se ha practicado hoy. */
  today: { movement: boolean; calm: boolean }
  xp: number
  level: LevelProgress
  streak: ProtectedStreak
  crystals: number
  quests: DailyQuest[]
  achievements: AchievementProgress[]
  owned: string[]
  equipped: Partial<Record<CosmeticSlot, string>>
}

/** Estado completo del juego, calculado desde el historial y los eventos. */
export function gamificationSummary(
  input: GamificationInput,
): GamificationSummary {
  const { sessions, calm, events, now, regionsOf } = input
  const date = dayKey(now)
  const days = xpByDay(sessions, calm)
  const xp = [...days.values()].reduce((sum, day) => sum + day.total, 0)
  const streak = protectedStreak(
    days.keys(),
    events.flatMap((event) =>
      event.kind === 'purchase' && event.itemId === SHIELD_ID
        ? [dayKey(new Date(event.at))]
        : [],
    ),
    now,
  )
  const today = days.get(date)
  return {
    date,
    today: {
      movement: (today?.movement ?? 0) > 0,
      calm: (today?.calm ?? 0) > 0,
    },
    xp,
    level: levelForXp(xp),
    streak,
    crystals: crystalBalance(events),
    quests: dailyQuests(date, sessions, calm).map((quest) =>
      withStatus(date, quest, events),
    ),
    achievements: evaluateAchievements(
      achievementStats({
        sessions,
        calm,
        days,
        bestStreak: streak.best,
        regionsOf,
      }),
    ),
    owned: ownedItems(events),
    equipped: equippedItems(events),
  }
}
