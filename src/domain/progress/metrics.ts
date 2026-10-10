import type { AssessmentResult } from '../assessment/types'
import { estimatePrescriptionSeconds } from '../exercise/prescription'
import type { Exercise } from '../exercise/types'
import { dailyCheckIns, dayKey } from '../session/checkin'
import { completedItemSeconds } from '../session/log'
import type {
  CompletedSessionItem,
  CompletionStatus,
  DailyCheckIn,
  SessionLog,
} from '../session/types'
import type { BodyRegion, Method } from '../shared/taxonomy'

export type RegionMinutes = { region: BodyRegion; minutes: number }
export type MethodMinutes = { method: Method; minutes: number }

export type WeekBucket = {
  weekStart: string
  sessions: number
  minutes: number
}

export type AssessmentPoint = {
  performedAt: string
  value: number
  unit: AssessmentResult['unit']
}

export type AssessmentTrend = {
  key: string
  protocolId: string
  /** La versión del protocolo forma parte de la clave: no se mezclan versiones. */
  protocolVersion: number
  side?: AssessmentResult['side']
  points: AssessmentPoint[]
}

/**
 * Minutos realmente completados de una sesión (volumen ejecutado, no el
 * planificado). Un item saltado no aporta minutos (Fase 1).
 */
export function sessionMinutes(session: SessionLog): number {
  const seconds = session.completedItems.reduce(
    (total, item) => total + completedItemSeconds(item),
    0,
  )
  return Math.round(seconds / 60)
}

export function totalMinutes(sessions: SessionLog[]): number {
  return sessions.reduce((total, session) => total + sessionMinutes(session), 0)
}

/** Minutos planificados (volumen planificado, no ejecutado). */
export function plannedSessionMinutes(session: SessionLog): number {
  const seconds = session.plannedItems.reduce(
    (total, item) => total + estimatePrescriptionSeconds(item.prescription),
    0,
  )
  return Math.round(seconds / 60)
}

export function totalPlannedMinutes(sessions: SessionLog[]): number {
  return sessions.reduce(
    (total, session) => total + plannedSessionMinutes(session),
    0,
  )
}

export type ToleranceSummary = {
  plannedItems: number
  completedItems: number
  skippedItems: number
  /** Proporción de items saltados (0–1). */
  skipRate: number
}

/** Tolerancia: cuánto de lo planificado se completa (items saltados). */
export function sessionTolerance(sessions: SessionLog[]): ToleranceSummary {
  let plannedItems = 0
  let completedItems = 0
  let skippedItems = 0
  for (const session of sessions) {
    for (const item of session.completedItems) {
      plannedItems += 1
      if (item.skipped || item.completedSets <= 0) skippedItems += 1
      else completedItems += 1
    }
  }
  return {
    plannedItems,
    completedItems,
    skippedItems,
    skipRate: plannedItems > 0 ? skippedItems / plannedItems : 0,
  }
}

export type ProgressInsight = {
  /** Clave i18n (el dominio nunca devuelve texto traducido). */
  key: string
  params?: Record<string, string | number>
  /** Datos que justifican el insight (trazabilidad). */
  data: Record<string, number>
}

const DURATION_BANDS: [number, number][] = [
  [0, 8],
  [8, 12],
  [12, 20],
  [20, Number.POSITIVE_INFINITY],
]

/**
 * Insights **descriptivos** (no causales) derivados de las sesiones. Cada uno
 * incluye los datos que lo justifican.
 */
export function progressInsights(
  sessions: SessionLog[],
  now: Date,
): ProgressInsight[] {
  const insights: ProgressInsight[] = []
  if (sessions.length === 0) return insights

  const counts = new Map<string, number>()
  for (const session of sessions) {
    const minutes = sessionMinutes(session)
    const band = DURATION_BANDS.findIndex(
      ([min, max]) => minutes >= min && minutes < max,
    )
    if (band < 0) continue
    const key = String(band)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  let bestBand = -1
  let bestCount = 0
  for (const [key, count] of counts) {
    if (count > bestCount) {
      bestCount = count
      bestBand = Number(key)
    }
  }
  const chosenBand = DURATION_BANDS[bestBand]
  if (chosenBand && bestCount >= 2) {
    insights.push({
      key: 'progress.insights.durationBand',
      params: {
        min: chosenBand[0],
        max: Number.isFinite(chosenBand[1]) ? chosenBand[1] : '∞',
        count: bestCount,
      },
      data: { sessions: bestCount, total: sessions.length },
    })
  }

  const tolerance = sessionTolerance(sessions)
  if (tolerance.plannedItems >= 5 && tolerance.skipRate >= 0.25) {
    insights.push({
      key: 'progress.insights.highSkips',
      params: { percent: Math.round(tolerance.skipRate * 100) },
      data: {
        skipped: tolerance.skippedItems,
        planned: tolerance.plannedItems,
      },
    })
  }

  const week = weeklyAdherence(sessions, now, 1)[0]
  if (week) {
    insights.push({
      key: 'progress.insights.weekSessions',
      params: { count: week.sessions },
      data: { sessions: week.sessions, minutes: week.minutes },
    })
  }

  return insights
}

/** Estado de ejecución de un item, derivado para logs legacy. */
export function itemCompletionStatus(
  item: CompletedSessionItem,
): CompletionStatus {
  if (item.status) return item.status
  return item.skipped ? 'skipped' : 'completed'
}

export type SessionCompletionSummary = {
  total: number
} & Record<CompletionStatus, number>

/** Recuento de items por estado de ejecución (para el historial). */
export function sessionCompletionSummary(
  session: SessionLog,
): SessionCompletionSummary {
  const summary: SessionCompletionSummary = {
    total: session.completedItems.length,
    completed: 0,
    partial: 0,
    skipped: 0,
    substituted: 0,
  }
  for (const item of session.completedItems) {
    summary[itemCompletionStatus(item)] += 1
  }
  return summary
}

function addMinutes(
  accumulator: Map<string, number>,
  key: string,
  minutes: number,
): void {
  accumulator.set(key, (accumulator.get(key) ?? 0) + minutes)
}

export function minutesByRegion(
  sessions: SessionLog[],
  catalog: Exercise[],
): RegionMinutes[] {
  const byId = new Map(catalog.map((exercise) => [exercise.id, exercise]))
  const totals = new Map<string, number>()

  for (const session of sessions) {
    for (const item of session.completedItems) {
      const exercise = byId.get(item.exerciseId)
      if (!exercise) continue
      const seconds = completedItemSeconds(item)
      if (seconds <= 0) continue
      const minutes = seconds / 60
      for (const region of exercise.regions) addMinutes(totals, region, minutes)
    }
  }

  return [...totals.entries()]
    .map(([region, minutes]) => ({
      region: region as BodyRegion,
      minutes: Math.round(minutes),
    }))
    .sort((a, b) => b.minutes - a.minutes)
}

export function minutesByMethod(
  sessions: SessionLog[],
  catalog: Exercise[],
): MethodMinutes[] {
  const byId = new Map(catalog.map((exercise) => [exercise.id, exercise]))
  const totals = new Map<string, number>()

  for (const session of sessions) {
    for (const item of session.completedItems) {
      const exercise = byId.get(item.exerciseId)
      if (!exercise) continue
      const seconds = completedItemSeconds(item)
      if (seconds <= 0) continue
      const minutes = seconds / 60
      for (const method of exercise.methods) addMinutes(totals, method, minutes)
    }
  }

  return [...totals.entries()]
    .map(([method, minutes]) => ({
      method: method as Method,
      minutes: Math.round(minutes),
    }))
    .sort((a, b) => b.minutes - a.minutes)
}

function mondayOf(date: Date): string {
  const utc = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  )
  const sinceMonday = (utc.getUTCDay() + 6) % 7
  utc.setUTCDate(utc.getUTCDate() - sinceMonday)
  return utc.toISOString().slice(0, 10)
}

export function weeklyAdherence(
  sessions: SessionLog[],
  now: Date,
  weeks = 4,
): WeekBucket[] {
  const buckets = new Map<string, WeekBucket>()
  for (let index = weeks - 1; index >= 0; index -= 1) {
    const date = new Date(now)
    date.setUTCDate(date.getUTCDate() - index * 7)
    const weekStart = mondayOf(date)
    buckets.set(weekStart, { weekStart, sessions: 0, minutes: 0 })
  }

  for (const session of sessions) {
    const weekStart = mondayOf(new Date(session.startedAt))
    const bucket = buckets.get(weekStart)
    if (!bucket) continue
    bucket.sessions += 1
    bucket.minutes += sessionMinutes(session)
  }

  return [...buckets.values()].sort((a, b) =>
    a.weekStart.localeCompare(b.weekStart),
  )
}

export function assessmentTrends(
  results: AssessmentResult[],
): AssessmentTrend[] {
  const groups = new Map<string, AssessmentTrend>()
  for (const result of results) {
    const key = `${result.protocolId}:${result.side ?? 'none'}:v${result.protocolVersion}`
    const trend = groups.get(key) ?? {
      key,
      protocolId: result.protocolId,
      protocolVersion: result.protocolVersion,
      side: result.side,
      points: [],
    }
    trend.points.push({
      performedAt: result.performedAt,
      value: result.value,
      unit: result.unit,
    })
    groups.set(key, trend)
  }

  for (const trend of groups.values()) {
    trend.points.sort((a, b) => a.performedAt.localeCompare(b.performedAt))
  }

  return [...groups.values()].sort((a, b) => a.key.localeCompare(b.key))
}

export type FollowUpOptions = {
  minAgeHours?: number
  maxAgeDays?: number
}

/** Sesiones completadas que ya tocan seguimiento a 24 h y siguen pendientes. */
export function pendingFollowUps(
  sessions: SessionLog[],
  now: Date,
  options: FollowUpOptions = {},
): SessionLog[] {
  const minAgeHours = options.minAgeHours ?? 24
  const maxAgeDays = options.maxAgeDays ?? 7
  const nowMs = now.getTime()

  return sessions.filter((session) => {
    if (!session.completedAt || session.followUp24h) return false
    const ageHours =
      (nowMs - new Date(session.completedAt).getTime()) / 3_600_000
    return ageHours >= minAgeHours && ageHours <= maxAgeDays * 24
  })
}

export type PostSessionAverages = {
  count: number
  avgPain?: number
  avgStiffness?: number
  avgUsefulness?: number
}

export function postSessionAverages(
  sessions: SessionLog[],
): PostSessionAverages {
  const withPain = sessions.filter(
    (session) => typeof session.postPain === 'number',
  )
  const withStiffness = sessions.filter(
    (session) => typeof session.postStiffness === 'number',
  )
  const withUsefulness = sessions.filter(
    (session) => typeof session.usefulness === 'number',
  )

  const average = (values: number[]): number | undefined =>
    values.length === 0
      ? undefined
      : Math.round(
          (values.reduce((total, v) => total + v, 0) / values.length) * 10,
        ) / 10

  return {
    count: sessions.length,
    avgPain: average(withPain.map((session) => session.postPain ?? 0)),
    avgStiffness: average(
      withStiffness.map((session) => session.postStiffness ?? 0),
    ),
    avgUsefulness: average(
      withUsefulness.map((session) => session.usefulness ?? 0),
    ),
  }
}

export type CheckInPoint = {
  date: string
  pain: number
  fatigue: number
  stiffness: number
}

export type CheckInAverages = {
  count: number
  avgPain?: number
  avgFatigue?: number
  avgStiffness?: number
}

/** Serie diaria de check-ins (0–10), un punto por día en orden ascendente. */
export function checkInTrend(checkIns: DailyCheckIn[]): CheckInPoint[] {
  return dailyCheckIns(checkIns).map((checkIn) => ({
    date: dayKey(new Date(checkIn.createdAt)),
    pain: checkIn.pain,
    fatigue: checkIn.fatigue,
    stiffness: checkIn.stiffness,
  }))
}

/** Puntos dentro de los últimos `days` días (incluido hoy). */
export function checkInsWithin(
  points: CheckInPoint[],
  now: Date,
  days: number,
): CheckInPoint[] {
  const since = new Date(now)
  since.setDate(since.getDate() - (days - 1))
  const key = dayKey(since)
  return points.filter((point) => point.date >= key)
}

export function averageCheckIns(points: CheckInPoint[]): CheckInAverages {
  const average = (values: number[]): number | undefined =>
    values.length === 0
      ? undefined
      : Math.round(
          (values.reduce((total, value) => total + value, 0) / values.length) *
            10,
        ) / 10

  return {
    count: points.length,
    avgPain: average(points.map((point) => point.pain)),
    avgFatigue: average(points.map((point) => point.fatigue)),
    avgStiffness: average(points.map((point) => point.stiffness)),
  }
}
