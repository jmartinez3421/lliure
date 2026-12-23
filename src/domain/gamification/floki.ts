import type { QuickMood } from '../session/quick-checkin'
import type { ProtectedStreak } from './streaks'

export type FlokiContext = {
  /** Día local; hace variar los saludos. */
  date: string
  hour: number
  /** Dolor registrado hoy o aviso de seguridad. */
  hurting: boolean
  mood?: QuickMood
  movedToday: boolean
  calmToday: boolean
  xp: number
  streak: ProtectedStreak
}

export type FlokiLine = {
  key: string
  params?: Record<string, number>
  /** Floki aparece cansado. */
  tired: boolean
}

type DayPart = 'morning' | 'afternoon' | 'night'

function dayPart(hour: number): DayPart {
  if (hour >= 5 && hour < 13) return 'morning'
  return hour >= 13 && hour < 21 ? 'afternoon' : 'night'
}

const GREETINGS: Record<DayPart, readonly [string, string]> = {
  morning: ['floki.line.morning-1', 'floki.line.morning-2'],
  afternoon: ['floki.line.afternoon-1', 'floki.line.afternoon-2'],
  night: ['floki.line.night-1', 'floki.line.night-2'],
}

const MOODS: Partial<Record<QuickMood, string>> = {
  great: 'floki.line.great',
  rusty: 'floki.line.rusty',
  drained: 'floki.line.drained',
}

/**
 * Lo que dice Floki en Senda: de lo más importante a lo más ligero. Con dolor
 * no bromea, y nunca reprocha una ausencia.
 */
export function flokiLine(context: FlokiContext): FlokiLine {
  const { mood, movedToday, calmToday, streak } = context
  const say = (key: string, params?: Record<string, number>): FlokiLine => ({
    key,
    ...(params && { params }),
    tired: false,
  })
  if (context.hurting) return say('floki.line.hurting')
  if (movedToday && calmToday) return say('floki.line.balance')
  if (movedToday) return say('floki.line.moved')
  if (calmToday) return say('floki.line.calmed')
  if (streak.shieldUsedYesterday) return say('floki.line.shield')
  const moodKey = mood && MOODS[mood]
  if (moodKey) return { key: moodKey, tired: mood === 'drained' }
  if (context.xp === 0) return say('floki.line.welcome')
  if (streak.days >= 3) return say('floki.line.streak', { count: streak.days })
  if (streak.days === 0) return say('floki.line.back')
  const day = Number(context.date.slice(-2)) || 0
  return say(GREETINGS[dayPart(context.hour)][day % 2]!)
}

/** Respuestas al tocarlo, en orden. */
export const FLOKI_TAP_KEYS = [
  'floki.tap.1',
  'floki.tap.2',
  'floki.tap.3',
  'floki.tap.4',
] as const

/** Prácticas que se proponen en Senda. Ninguna retiene el aire. */
export const CALM_SUGGESTIONS = [
  { slug: 'downshift', minutes: [3, 5, 10] },
  { slug: 'deep-rest', minutes: [10, 15, 20] },
  { slug: 'coherence', minutes: [3, 5, 10] },
  { slug: 'trench-reset', minutes: [2, 3, 5] },
  { slug: 'tundra-clouds', minutes: [5, 10, 15] },
  { slug: 'body-scan', minutes: [5, 10, 15] },
] as const

export type CalmSuggestion = (typeof CALM_SUGGESTIONS)[number]

/** Calma para este momento: tras moverte, con poca energía o según la hora. */
export function suggestCalm(input: {
  hour: number
  movedToday: boolean
  mood?: QuickMood
}): CalmSuggestion {
  const pick = (slug: CalmSuggestion['slug']) =>
    CALM_SUGGESTIONS.find((item) => item.slug === slug)!
  const { hour } = input
  if (input.movedToday) return pick('downshift')
  if (hour >= 21 || hour < 5) return pick('body-scan')
  if (input.mood === 'drained') return pick('deep-rest')
  if (hour < 12) return pick('coherence')
  return hour < 18 ? pick('trench-reset') : pick('tundra-clouds')
}
