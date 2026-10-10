import type { ActivityKind, DailyCheckIn } from './types'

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

/** Minutos por defecto hasta la actividad cuando no hay check-in real. */
export const BASELINE_ACTIVITY_MINUTES = 240

/**
 * Check-in neutro (sin dolor/fatiga) con el contexto disponible. Único punto
 * para que Hoy y el planificador diario no dupliquen la construcción.
 */
export function baselineCheckIn(input: {
  id: string
  createdAt: string
  availableMinutes: number
  activity?: ActivityKind
  startsInMinutes?: number
}): DailyCheckIn {
  return {
    id: input.id,
    createdAt: input.createdAt,
    stiffness: 0,
    fatigue: 0,
    pain: 0,
    painRegions: [],
    domsRegions: [],
    redFlags: [],
    availableMinutes: input.availableMinutes,
    nextActivity: input.activity
      ? {
          kind: input.activity,
          startsInMinutes: input.startsInMinutes ?? BASELINE_ACTIVITY_MINUTES,
        }
      : undefined,
  }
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
