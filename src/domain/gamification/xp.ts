import { dayKey } from '../session/checkin'
import { completedItemSeconds } from '../session/log'
import type { SessionLog } from '../session/types'
import type { WellnessSessionLog } from '../wellness/types'

export const XP_PER_MINUTE = 10
/** Bonus Sin Saltos. */
export const FULL_SESSION_XP = 10
/** Bonus Equilibrio: movimiento y Calma el mismo día. */
export const BALANCE_RATE = 0.25
/** A partir de aquí, más volumen no da más XP. */
export const MAX_SESSION_MINUTES = 60
/** Menos de un minuto no cuenta como práctica. */
const MIN_SESSION_SECONDS = 60

/** Segundos ejecutados de una sesión terminada; 0 si no llega a contar. */
export function movementSeconds(session: SessionLog): number {
  if (!session.completedAt) return 0
  const seconds = session.completedItems.reduce(
    (total, item) => total + completedItemSeconds(item),
    0,
  )
  return seconds >= MIN_SESSION_SECONDS ? seconds : 0
}

export function calmMinutes(log: WellnessSessionLog): number {
  return Number.isFinite(log.minutes) ? Math.max(0, log.minutes) : 0
}

/**
 * Sesión sin saltos. Parar por dolor o porque es demasiado difícil no la
 * estropea: el juego nunca debe empujar a seguir con molestias.
 */
export function isFullSession(session: SessionLog): boolean {
  if (session.completionConfidence !== 'exact') return false
  if (movementSeconds(session) === 0) return false
  return session.completedItems.every(
    (item) =>
      item.completedSets >= item.prescription.sets ||
      item.skippedReason === 'pain' ||
      item.skippedReason === 'too-hard',
  )
}

function minutesToXp(minutes: number): number {
  return Math.round(Math.min(minutes, MAX_SESSION_MINUTES) * XP_PER_MINUTE)
}

export function sessionXp(session: SessionLog): number {
  return (
    minutesToXp(movementSeconds(session) / 60) +
    (isFullSession(session) ? FULL_SESSION_XP : 0)
  )
}

export function calmXp(log: WellnessSessionLog): number {
  return minutesToXp(calmMinutes(log))
}

export type DayXp = {
  movement: number
  calm: number
  balance: number
  total: number
}

/** XP por día local, con el Bonus Equilibrio aplicado. */
export function xpByDay(
  sessions: SessionLog[],
  calm: WellnessSessionLog[],
): Map<string, DayXp> {
  const days = new Map<string, DayXp>()
  const add = (startedAt: string, area: 'movement' | 'calm', xp: number) => {
    if (xp <= 0) return
    const key = dayKey(new Date(startedAt))
    const day = days.get(key) ?? { movement: 0, calm: 0, balance: 0, total: 0 }
    day[area] += xp
    days.set(key, day)
  }
  for (const session of sessions) {
    add(session.startedAt, 'movement', sessionXp(session))
  }
  for (const log of calm) add(log.startedAt, 'calm', calmXp(log))
  for (const day of days.values()) {
    const base = day.movement + day.calm
    day.balance =
      day.movement > 0 && day.calm > 0 ? Math.round(base * BALANCE_RATE) : 0
    day.total = base + day.balance
  }
  return days
}
