import { completedItemSeconds } from '../session/log'
import type { SessionLog } from '../session/types'
import type { BodyRegion } from '../shared/taxonomy'
import type { WellnessSessionLog } from '../wellness/types'
import type { RegionsOf } from './types'
import { calmMinutes, isFullSession, movementSeconds, type DayXp } from './xp'

export type AchievementStats = {
  sessions: number
  movementMinutes: number
  fullSessions: number
  /** Sesiones empezadas antes de las 9. */
  earlySessions: number
  /** Ejercicios distintos realizados. */
  exercises: number
  /** Ejercicios realizados por zona. */
  hips: number
  ankles: number
  shoulders: number
  calmSessions: number
  breathingSessions: number
  calmMinutes: number
  /** Días con movimiento y Calma. */
  balanceDays: number
  bestStreak: number
}

export function achievementStats(input: {
  sessions: SessionLog[]
  calm: WellnessSessionLog[]
  days: Map<string, DayXp>
  bestStreak: number
  regionsOf: RegionsOf
}): AchievementStats {
  const sessions = input.sessions.filter((log) => movementSeconds(log) > 0)
  const calm = input.calm.filter((log) => calmMinutes(log) > 0)
  const done = sessions
    .flatMap((session) => session.completedItems)
    .filter((item) => completedItemSeconds(item) > 0)
    .map((item) => item.exerciseId)
  const inRegion = (region: BodyRegion) =>
    done.filter((id) => input.regionsOf(id).includes(region)).length

  return {
    sessions: sessions.length,
    movementMinutes: Math.floor(
      sessions.reduce((sum, log) => sum + movementSeconds(log), 0) / 60,
    ),
    fullSessions: sessions.filter(isFullSession).length,
    earlySessions: sessions.filter(
      (session) => new Date(session.startedAt).getHours() < 9,
    ).length,
    exercises: new Set(done).size,
    hips: inRegion('hip-adductors'),
    ankles: inRegion('ankle-foot'),
    shoulders: inRegion('shoulder-scapula'),
    calmSessions: calm.length,
    breathingSessions: calm.filter((log) => log.kind === 'breathing').length,
    calmMinutes: Math.floor(
      calm.reduce((sum, log) => sum + calmMinutes(log), 0),
    ),
    balanceDays: [...input.days.values()].filter((day) => day.balance > 0)
      .length,
    bestStreak: input.bestStreak,
  }
}

type AchievementDefinition = {
  id: string
  titleKey: string
  descriptionKey: string
  stat: keyof AchievementStats
  target: number
}

export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  {
    id: 'first-howl',
    titleKey: 'gamification.achievements.first-howl.title',
    descriptionKey: 'gamification.achievements.first-howl.description',
    stat: 'sessions',
    target: 1,
  },
  {
    id: 'pack-10',
    titleKey: 'gamification.achievements.pack-10.title',
    descriptionKey: 'gamification.achievements.pack-10.description',
    stat: 'sessions',
    target: 10,
  },
  {
    id: 'pack-50',
    titleKey: 'gamification.achievements.pack-50.title',
    descriptionKey: 'gamification.achievements.pack-50.description',
    stat: 'sessions',
    target: 50,
  },
  {
    id: 'pack-100',
    titleKey: 'gamification.achievements.pack-100.title',
    descriptionKey: 'gamification.achievements.pack-100.description',
    stat: 'sessions',
    target: 100,
  },
  {
    id: 'minutes-600',
    titleKey: 'gamification.achievements.minutes-600.title',
    descriptionKey: 'gamification.achievements.minutes-600.description',
    stat: 'movementMinutes',
    target: 600,
  },
  {
    id: 'streak-3',
    titleKey: 'gamification.achievements.streak-3.title',
    descriptionKey: 'gamification.achievements.streak-3.description',
    stat: 'bestStreak',
    target: 3,
  },
  {
    id: 'streak-7',
    titleKey: 'gamification.achievements.streak-7.title',
    descriptionKey: 'gamification.achievements.streak-7.description',
    stat: 'bestStreak',
    target: 7,
  },
  {
    id: 'streak-30',
    titleKey: 'gamification.achievements.streak-30.title',
    descriptionKey: 'gamification.achievements.streak-30.description',
    stat: 'bestStreak',
    target: 30,
  },
  {
    id: 'no-skips-5',
    titleKey: 'gamification.achievements.no-skips-5.title',
    descriptionKey: 'gamification.achievements.no-skips-5.description',
    stat: 'fullSessions',
    target: 5,
  },
  {
    id: 'explorer-25',
    titleKey: 'gamification.achievements.explorer-25.title',
    descriptionKey: 'gamification.achievements.explorer-25.description',
    stat: 'exercises',
    target: 25,
  },
  {
    id: 'explorer-60',
    titleKey: 'gamification.achievements.explorer-60.title',
    descriptionKey: 'gamification.achievements.explorer-60.description',
    stat: 'exercises',
    target: 60,
  },
  {
    id: 'free-hips',
    titleKey: 'gamification.achievements.free-hips.title',
    descriptionKey: 'gamification.achievements.free-hips.description',
    stat: 'hips',
    target: 30,
  },
  {
    id: 'steady-ankles',
    titleKey: 'gamification.achievements.steady-ankles.title',
    descriptionKey: 'gamification.achievements.steady-ankles.description',
    stat: 'ankles',
    target: 30,
  },
  {
    id: 'loose-shoulders',
    titleKey: 'gamification.achievements.loose-shoulders.title',
    descriptionKey: 'gamification.achievements.loose-shoulders.description',
    stat: 'shoulders',
    target: 30,
  },
  {
    id: 'early-wolf',
    titleKey: 'gamification.achievements.early-wolf.title',
    descriptionKey: 'gamification.achievements.early-wolf.description',
    stat: 'earlySessions',
    target: 5,
  },
  {
    id: 'first-calm',
    titleKey: 'gamification.achievements.first-calm.title',
    descriptionKey: 'gamification.achievements.first-calm.description',
    stat: 'calmSessions',
    target: 1,
  },
  {
    id: 'sigh-master',
    titleKey: 'gamification.achievements.sigh-master.title',
    descriptionKey: 'gamification.achievements.sigh-master.description',
    stat: 'breathingSessions',
    target: 10,
  },
  {
    id: 'ice-mind',
    titleKey: 'gamification.achievements.ice-mind.title',
    descriptionKey: 'gamification.achievements.ice-mind.description',
    stat: 'calmMinutes',
    target: 60,
  },
  {
    id: 'deep-tundra',
    titleKey: 'gamification.achievements.deep-tundra.title',
    descriptionKey: 'gamification.achievements.deep-tundra.description',
    stat: 'calmMinutes',
    target: 300,
  },
  {
    id: 'total-balance',
    titleKey: 'gamification.achievements.total-balance.title',
    descriptionKey: 'gamification.achievements.total-balance.description',
    stat: 'balanceDays',
    target: 10,
  },
]

export type AchievementProgress = {
  id: string
  titleKey: string
  descriptionKey: string
  current: number
  target: number
  unlocked: boolean
}

export function evaluateAchievements(
  stats: AchievementStats,
): AchievementProgress[] {
  return ACHIEVEMENTS.map(({ stat, ...achievement }) => ({
    ...achievement,
    current: Math.min(achievement.target, stats[stat]),
    unlocked: stats[stat] >= achievement.target,
  }))
}
