import type { DailyCheckIn } from './types'

/** Estados de un toque. «Molestia puntual» no está: exige el formulario. */
export const QUICK_MOODS = ['great', 'rusty', 'drained'] as const

export type QuickMood = (typeof QUICK_MOODS)[number]

type MoodSignals = Pick<
  DailyCheckIn,
  'stiffness' | 'fatigue' | 'energy' | 'recovery'
>

/** Rigidez y fatiga en 0–10; energía y recuperación en 1–5. */
const SIGNALS: Record<QuickMood, MoodSignals> = {
  great: { stiffness: 0, fatigue: 0, energy: 5, recovery: 5 },
  rusty: { stiffness: 8, fatigue: 0, energy: undefined, recovery: undefined },
  drained: { stiffness: 0, fatigue: 6, energy: 2, recovery: 2 },
}

export function quickCheckIn(
  mood: QuickMood,
  base: DailyCheckIn,
): DailyCheckIn {
  return { ...base, ...SIGNALS[mood] }
}

/**
 * ¿El check-in guarda dolor, alarmas o detalle por zonas? Un toque no debe
 * borrarlos: hay que revisarlo en el formulario.
 */
export function needsDetailedReview(
  checkIn: DailyCheckIn | undefined,
): boolean {
  if (!checkIn) return false
  return (
    checkIn.pain > 0 ||
    checkIn.painRegions.length > 0 ||
    checkIn.redFlags.length > 0 ||
    Object.keys(checkIn.sorenessByRegion ?? {}).length > 0 ||
    Object.keys(checkIn.stiffnessByRegion ?? {}).length > 0
  )
}

/** Chip que corresponde a un check-in guardado, si coincide con alguno. */
export function moodOf(checkIn: DailyCheckIn): QuickMood | undefined {
  if (needsDetailedReview(checkIn)) return undefined
  return QUICK_MOODS.find((mood) => {
    const signals = SIGNALS[mood]
    return (
      checkIn.stiffness === signals.stiffness &&
      checkIn.fatigue === signals.fatigue &&
      checkIn.energy === signals.energy &&
      checkIn.recovery === signals.recovery
    )
  })
}
