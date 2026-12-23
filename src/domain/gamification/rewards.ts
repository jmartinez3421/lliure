import type { AchievementProgress } from './achievements'
import type { LevelProgress } from './levels'
import type { DailyQuest } from './quests'
import { gamificationSummary, type GamificationInput } from './summary'
import { FULL_SESSION_XP, MAX_SESSION_MINUTES, XP_PER_MINUTE } from './xp'

export type PracticeRewards = {
  xp: number
  before: LevelProgress
  after: LevelProgress
  leveledUp: boolean
  streak: { days: number; grew: boolean }
  /** Insignias que se consiguen con esta práctica. */
  unlocked: AchievementProgress[]
  /** Misiones de hoy ya completadas, recogidas o no. */
  quests: DailyQuest[]
}

/**
 * Lo que aporta una práctica: el estado con ella menos el estado sin ella. Así
 * nunca se aparta de lo que luego muestran Senda y la Guarida.
 */
export function practiceRewards(
  input: GamificationInput & { practiceId: string },
): PracticeRewards {
  const { practiceId, ...current } = input
  const without = <T extends { id: string }>(logs: T[]) =>
    logs.filter((log) => log.id !== practiceId)
  const after = gamificationSummary(current)
  const before = gamificationSummary({
    ...current,
    sessions: without(current.sessions),
    calm: without(current.calm),
  })
  const had = new Set(
    before.achievements
      .filter((entry) => entry.unlocked)
      .map((entry) => entry.id),
  )
  return {
    xp: after.xp - before.xp,
    before: before.level,
    after: after.level,
    leveledUp: after.level.level > before.level.level,
    streak: {
      days: after.streak.days,
      grew: after.streak.activeToday && !before.streak.activeToday,
    },
    unlocked: after.achievements.filter(
      (entry) => entry.unlocked && !had.has(entry.id),
    ),
    quests: after.quests.filter((quest) => quest.status !== 'active'),
  }
}

/** XP de una sesión de movimiento si se completa entera. */
export function estimatedXp(minutes: number): number {
  return (
    Math.round(Math.min(minutes, MAX_SESSION_MINUTES) * XP_PER_MINUTE) +
    FULL_SESSION_XP
  )
}
