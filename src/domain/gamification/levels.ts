export const MAX_LEVEL = 20

/** Un título cada cuatro niveles. */
export const LEVEL_TITLES = [
  'gamification.levels.stray-pup',
  'gamification.levels.agile-tracker',
  'gamification.levels.blizzard-wolf',
  'gamification.levels.tundra-alpha',
  'gamification.levels.lliure-spirit',
] as const

const LEVELS_PER_TITLE = MAX_LEVEL / LEVEL_TITLES.length

/** XP para pasar de `level` al siguiente: 100, 150, 200… */
function xpToNext(level: number): number {
  return 100 + 50 * (level - 1)
}

export type LevelProgress = {
  level: number
  titleKey: string
  /** XP acumulada dentro del nivel. */
  current: number
  /** XP que pide el nivel. */
  target: number
}

export function levelForXp(xp: number): LevelProgress {
  let remaining = Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : 0
  let level = 1
  while (level < MAX_LEVEL && remaining >= xpToNext(level)) {
    remaining -= xpToNext(level)
    level += 1
  }
  const target = xpToNext(Math.min(level, MAX_LEVEL - 1))
  return {
    level,
    titleKey: LEVEL_TITLES[Math.floor((level - 1) / LEVELS_PER_TITLE)]!,
    current: level === MAX_LEVEL ? target : remaining,
    target,
  }
}
