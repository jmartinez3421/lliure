import type { DailyCheckIn } from './types'

/**
 * El check-in usa una escala 1–5 (más amable que 0–10). El dominio de
 * seguridad trabaja en 0–10, por lo que aquí vive la única conversión.
 */
export function levelToScore(level: number): number {
  const clamped = Math.min(5, Math.max(1, Math.round(level)))
  return (clamped - 1) * 2
}

export function scoreToLevel(score: number): number {
  return Math.min(5, Math.max(1, Math.round(score / 2 + 1)))
}

/** Nivel 1–5 con un decimal, para medias. */
export function scoreToLevelDecimal(score: number): number {
  return Math.round((score / 2 + 1) * 10) / 10
}

/** Clave de día local (YYYY-MM-DD) para agrupar check-ins diarios. */
export function dayKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Check-ins reducidos a uno por día (el último), en orden cronológico. */
export function dailyCheckIns(checkIns: DailyCheckIn[]): DailyCheckIn[] {
  const byDay = new Map<string, DailyCheckIn>()
  for (const checkIn of [...checkIns].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  )) {
    byDay.set(dayKey(new Date(checkIn.createdAt)), checkIn)
  }
  return [...byDay.values()]
}

/** Último check-in registrado en un día concreto. */
export function checkInForDay(
  checkIns: DailyCheckIn[],
  day: Date,
): DailyCheckIn | undefined {
  const key = dayKey(day)
  const matches = checkIns
    .filter((checkIn) => dayKey(new Date(checkIn.createdAt)) === key)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  return matches[matches.length - 1]
}
