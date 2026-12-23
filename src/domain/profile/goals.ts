import { sessionTolerance, weeklyAdherence } from '../progress/metrics'
import { dayKey } from '../session/checkin'
import type { SessionLog } from '../session/types'
import type { WeeklyGoal } from './types'

/** Objetivo semanal cuando el usuario no ha elegido ninguno ni tiene agenda. */
export const DEFAULT_WEEKLY_GOAL: WeeklyGoal = { kind: 'sessions', target: 3 }

/** Progreso del objetivo semanal (flexible: sesiones o minutos). */
export type WeeklyGoalProgress = {
  kind: WeeklyGoal['kind']
  target: number
  done: number
  remaining: number
  met: boolean
}

export function weeklyGoalProgress(
  sessions: SessionLog[],
  now: Date,
  goal: WeeklyGoal,
): WeeklyGoalProgress {
  const week = weeklyAdherence(sessions, now, 1)[0]
  const done =
    goal.kind === 'sessions' ? (week?.sessions ?? 0) : (week?.minutes ?? 0)
  const target = Math.max(1, goal.target)
  return {
    kind: goal.kind,
    target,
    done,
    remaining: Math.max(0, target - done),
    met: done >= target,
  }
}

function mondayKey(date: Date): string {
  const copy = new Date(date)
  const sinceMonday = (copy.getDay() + 6) % 7
  copy.setDate(copy.getDate() - sinceMonday)
  return dayKey(copy)
}

export type ActivityStreak = {
  /** Días con al menos una sesión en los últimos 7 días. */
  activeDays: number
  /** Semanas consecutivas con actividad (no se resetea a 0 si la actual está vacía). */
  activeWeeks: number
}

/**
 * Constancia **compasiva**: no hay reset punitivo. Si la semana actual no tiene
 * actividad, la cuenta empieza en la última semana con práctica.
 */
export function activityStreak(
  sessions: SessionLog[],
  now: Date,
): ActivityStreak {
  const completed = sessions.filter((session) => session.completedAt)
  const weeks = new Set(
    completed.map((session) => mondayKey(new Date(session.startedAt))),
  )
  let activeWeeks = 0
  const cursor = new Date(now)
  if (!weeks.has(mondayKey(cursor))) cursor.setDate(cursor.getDate() - 7)
  while (weeks.has(mondayKey(cursor))) {
    activeWeeks += 1
    cursor.setDate(cursor.getDate() - 7)
  }

  const since = new Date(now)
  since.setDate(since.getDate() - 6)
  since.setHours(0, 0, 0, 0)
  const activeDays = new Set(
    completed
      .filter((session) => new Date(session.startedAt) >= since)
      .map((session) => dayKey(new Date(session.startedAt))),
  ).size

  return { activeDays, activeWeeks }
}

export type WeeklySummary = {
  sessions: number
  minutes: number
  /** Clave i18n de la acción concreta recomendada. */
  actionKey: string
  params?: Record<string, string | number>
}

/** Resumen semanal local con **una** acción concreta. */
export function weeklySummary(
  sessions: SessionLog[],
  now: Date,
  goal: WeeklyGoal,
): WeeklySummary {
  const week = weeklyAdherence(sessions, now, 1)[0]
  const count = week?.sessions ?? 0
  const minutes = week?.minutes ?? 0
  const progress = weeklyGoalProgress(sessions, now, goal)
  if (count === 0) {
    return {
      sessions: count,
      minutes,
      actionKey: 'progress.goal.action.start',
    }
  }
  if (!progress.met && progress.remaining <= 1) {
    return {
      sessions: count,
      minutes,
      actionKey: 'progress.goal.action.close',
      params: { remaining: progress.remaining },
    }
  }
  if (!progress.met) {
    return {
      sessions: count,
      minutes,
      actionKey: 'progress.goal.action.keep',
      params: { remaining: progress.remaining },
    }
  }
  return { sessions: count, minutes, actionKey: 'progress.goal.action.met' }
}

export type DurationAdjustment = {
  suggestedMinutes: number
  reasonKey: string
}

/**
 * Sugerencia conservadora de acortar la sesión si se salta mucho en las últimas
 * semanas. Reversible y explicada.
 */
export function suggestDurationAdjustment(
  sessions: SessionLog[],
  now: Date,
  currentMinutes: number,
): DurationAdjustment | undefined {
  const since = new Date(now)
  since.setDate(since.getDate() - 21)
  const recent = sessions.filter(
    (session) => session.completedAt && new Date(session.startedAt) >= since,
  )
  if (recent.length < 3) return undefined
  const tolerance = sessionTolerance(recent)
  if (tolerance.skipRate < 0.4) return undefined
  return {
    suggestedMinutes: Math.max(5, Math.round(currentMinutes * 0.75)),
    reasonKey: 'progress.adjust.shorter',
  }
}

export type WeekTrailDay = {
  date: Date
  isToday: boolean
  /** `quiet` es un día pasado sin sesión: se muestra, no se reprocha. */
  state: 'done' | 'quiet' | 'today' | 'ahead'
}

/** La semana en curso, de lunes a domingo, para dibujarla como un camino. */
export function weekTrail(sessions: SessionLog[], now: Date): WeekTrailDay[] {
  const done = new Set(
    sessions
      .filter((session) => session.completedAt)
      .map((session) => dayKey(new Date(session.startedAt))),
  )
  const today = dayKey(now)
  const sinceMonday = (now.getDay() + 6) % 7
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - sinceMonday + index,
    )
    const key = dayKey(date)
    const isToday = key === today
    return {
      date,
      isToday,
      state: done.has(key)
        ? 'done'
        : isToday
          ? 'today'
          : index < sinceMonday
            ? 'quiet'
            : 'ahead',
    }
  })
}
