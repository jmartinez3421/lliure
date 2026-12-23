import type { Exercise } from '../exercise/types'
import type { SessionLog } from '../session/types'
import type { RecommendationPolicy } from './policy'

/** Uso reciente de un ejercicio. */
export type Exposure = {
  /** Días naturales desde la última vez (0 = hoy). */
  daysSince: number
  /** Días distintos en los que se ha hecho dentro de la ventana. */
  days: number
}

const DAY_MS = 86_400_000

/** Número de día local: compara fechas sin que importen hora ni zona horaria. */
export function dayNumber(date: Date): number {
  return Math.round(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS,
  )
}

/**
 * Ejercicios **realmente hechos** en la ventana de rotación, por id canónico
 * (una variante documentada cuenta como el original). Los saltados no cuentan.
 */
export function recentExposures(
  sessions: SessionLog[],
  exercises: Exercise[],
  now: Date,
  windowDays: number,
): Map<string, Exposure> {
  const canonicalId = new Map(
    exercises.map((item) => [item.id, item.duplicateOf ?? item.id]),
  )
  const today = dayNumber(now)
  const daysById = new Map<string, Set<number>>()
  for (const session of sessions) {
    const day = dayNumber(new Date(session.startedAt))
    const age = today - day
    if (age < 0 || age >= windowDays) continue
    for (const item of session.completedItems) {
      if (item.skipped || item.completedSets <= 0) continue
      const id = canonicalId.get(item.exerciseId) ?? item.exerciseId
      const days = daysById.get(id) ?? new Set<number>()
      days.add(day)
      daysById.set(id, days)
    }
  }
  return new Map(
    [...daysById].map(([id, days]) => [
      id,
      { daysSince: today - Math.max(...days), days: days.size },
    ]),
  )
}

/** Rutinas de la biblioteca hechas en los últimos días. */
export function recentTemplateIds(
  sessions: SessionLog[],
  now: Date,
  windowDays: number,
): Set<string> {
  const today = dayNumber(now)
  const ids = new Set<string>()
  for (const session of sessions) {
    if (!session.templateId) continue
    const age = today - dayNumber(new Date(session.startedAt))
    if (age >= 0 && age < windowDays) ids.add(session.templateId)
  }
  return ids
}

/**
 * Penalización por repetición. El núcleo descansa un día y vuelve (progresar
 * exige constancia); el resto espera su turno a lo largo de la semana.
 */
export function repetitionPenalty(
  exposure: Exposure | undefined,
  isCore: boolean,
  policy: RecommendationPolicy,
): number {
  if (!exposure) return 0
  const maxDays = isCore ? policy.maxCoreDays : policy.maxAccessoryDays
  const saturated = exposure.days >= maxDays ? policy.rotationPenalty : 0
  if (isCore) {
    return exposure.daysSince < policy.coreRestDays
      ? policy.rotationPenalty + saturated
      : saturated
  }
  const freshness = Math.min(1, exposure.daysSince / policy.rotationWindowDays)
  return policy.rotationPenalty * (1 - freshness) + saturated
}

/**
 * Turno del día para los accesorios (0–1): recorre el catálogo con la fecha,
 * de modo que la propuesta cambia aunque ayer no se entrenara. Sin azar: el
 * mismo día da siempre el mismo turno.
 */
export function dailyTurn(index: number, now: Date, cycleDays: number): number {
  const step = (index + dayNumber(now)) % cycleDays
  return step / Math.max(1, cycleDays - 1)
}
