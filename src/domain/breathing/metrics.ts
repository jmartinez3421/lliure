import { dayKey } from '../session/checkin'

/** Lo que necesita la gráfica de cualquier práctica de Calma. */
export type TimedPractice = { startedAt: string; minutes: number }

export type BreathingDay = {
  /** Clave local YYYY-MM-DD. */
  date: string
  minutes: number
}

export type BreathingRangeId = '7' | '30' | '90' | 'all'

export const BREATHING_RANGES: { id: BreathingRangeId; days?: number }[] = [
  { id: '7', days: 7 },
  { id: '30', days: 30 },
  { id: '90', days: 90 },
  { id: 'all' },
]

function startOfDay(date: Date): Date {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

function endOfDay(date: Date): Date {
  const copy = new Date(date)
  copy.setHours(23, 59, 59, 999)
  return copy
}

/** Minutos respirados agrupados por día local. */
export function breathingMinutesByDay(
  sessions: TimedPractice[],
): Map<string, number> {
  const totals = new Map<string, number>()
  for (const session of sessions) {
    if (!session.minutes) continue
    const key = dayKey(new Date(session.startedAt))
    totals.set(key, (totals.get(key) ?? 0) + session.minutes)
  }
  return totals
}

export function earliestBreathingDate(
  sessions: TimedPractice[],
): Date | undefined {
  let earliest: Date | undefined
  for (const session of sessions) {
    const date = new Date(session.startedAt)
    if (Number.isNaN(date.getTime())) continue
    if (!earliest || date < earliest) earliest = date
  }
  return earliest
}

/**
 * Ventana de `range` días que termina hoy menos `offset` ventanas. Con
 * `offset = 0` es el periodo más reciente; `offset = 1`, el anterior, etc.
 * Para `all` devuelve todo el histórico disponible.
 */
export function breathingWindow(
  now: Date,
  range: BreathingRangeId,
  offset: number,
  sessions: TimedPractice[] = [],
): { start: Date; end: Date } {
  if (range === 'all') {
    const earliest = earliestBreathingDate(sessions)
    return {
      start: startOfDay(earliest ?? now),
      end: endOfDay(now),
    }
  }
  const span = Number(range)
  const end = endOfDay(now)
  end.setDate(end.getDate() - Math.max(0, offset) * span)
  const start = startOfDay(end)
  start.setDate(start.getDate() - (span - 1))
  return { start, end }
}

/** Serie diaria completa (incluye días a 0) entre `start` y `end`. */
export function breathingSeries(
  sessions: TimedPractice[],
  start: Date,
  end: Date,
): BreathingDay[] {
  const totals = breathingMinutesByDay(sessions)
  const days: BreathingDay[] = []
  const cursor = startOfDay(start)
  const last = startOfDay(end)
  while (cursor <= last) {
    const key = dayKey(cursor)
    days.push({ date: key, minutes: totals.get(key) ?? 0 })
    cursor.setDate(cursor.getDate() + 1)
  }
  return days
}

export function breathingWindowTotal(days: BreathingDay[]): number {
  return days.reduce((total, day) => total + day.minutes, 0)
}

/** Si queda historial anterior al inicio de la ventana actual. */
export function canGoBackInTime(
  sessions: TimedPractice[],
  start: Date,
): boolean {
  const earliest = earliestBreathingDate(sessions)
  if (!earliest) return false
  return startOfDay(earliest) < startOfDay(start)
}
