import type { SportFamily } from '../sports/types'

/**
 * Eventos de analítica **locales y sin datos sensibles**. Solo enteros, booleanos
 * y enumeraciones acotadas: nunca texto libre, notas, dolor ni datos médicos.
 */
export type AnalyticsEvent =
  | {
      name: 'onboarding_completed'
      sports: number
      families: SportFamily[]
    }
  | {
      name: 'routine_started'
      source: 'today' | 'library' | 'routine' | 'exercise'
      minutes?: number
    }
  | { name: 'routine_completed'; minutes: number }
  | { name: 'routine_abandoned'; minutes: number }
  | { name: 'exercise_substituted' }
  | { name: 'duration_chosen'; minutes: number }
  | { name: 'reason_opened' }
  | { name: 'usefulness_rated'; value: number }

export type AnalyticsEventName = AnalyticsEvent['name']

/** Evento persistido localmente (solo con consentimiento). */
export type StoredAnalyticsEvent = {
  id: string
  name: AnalyticsEventName
  at: string
  event: AnalyticsEvent
}

export type AnalyticsSummary = {
  total: number
  byName: Partial<Record<AnalyticsEventName, number>>
  chosenMinutes: number
  completedMinutes: number
  abandonedMinutes: number
  substitutions: number
  usefulnessAvg?: number
}

/** Agregados puros sobre los eventos locales (para la vista de analítica). */
export function summarizeAnalytics(
  events: StoredAnalyticsEvent[],
): AnalyticsSummary {
  const byName: Partial<Record<AnalyticsEventName, number>> = {}
  let chosenMinutes = 0
  let completedMinutes = 0
  let abandonedMinutes = 0
  let substitutions = 0
  const usefulness: number[] = []
  for (const stored of events) {
    byName[stored.name] = (byName[stored.name] ?? 0) + 1
    const event = stored.event
    if (event.name === 'duration_chosen') chosenMinutes += event.minutes
    if (event.name === 'routine_completed') completedMinutes += event.minutes
    if (event.name === 'routine_abandoned') abandonedMinutes += event.minutes
    if (event.name === 'exercise_substituted') substitutions += 1
    if (event.name === 'usefulness_rated') usefulness.push(event.value)
  }
  return {
    total: events.length,
    byName,
    chosenMinutes,
    completedMinutes,
    abandonedMinutes,
    substitutions,
    usefulnessAvg:
      usefulness.length > 0
        ? Math.round(
            (usefulness.reduce((total, value) => total + value, 0) /
              usefulness.length) *
              10,
          ) / 10
        : undefined,
  }
}

/** Informe de diagnóstico **sin datos personales**. */
export type DiagnosticReport = {
  app: 'lliure'
  generatedAt: string
  appVersion: string
  schemaVersion: number
  contentVersion: string
  analytics: AnalyticsSummary
}

export function buildDiagnosticReport(input: {
  generatedAt: string
  appVersion: string
  schemaVersion: number
  contentVersion: string
  events: StoredAnalyticsEvent[]
}): DiagnosticReport {
  return {
    app: 'lliure',
    generatedAt: input.generatedAt,
    appVersion: input.appVersion,
    schemaVersion: input.schemaVersion,
    contentVersion: input.contentVersion,
    analytics: summarizeAnalytics(input.events),
  }
}

/**
 * Defensa en profundidad: elimina cualquier cadena larga que pudiera colarse
 * como identificador (los eventos tipados no deberían llevarla). Devuelve una
 * copia segura o `undefined` si el evento no es válido.
 */
export function sanitizeAnalyticsEvent(
  event: AnalyticsEvent,
): AnalyticsEvent | undefined {
  const clone = structuredCloneSafe(event)
  stripLongStrings(clone)
  return clone
}

function structuredCloneSafe<T>(value: T): T {
  if (typeof structuredClone === 'function') return structuredClone(value)
  return JSON.parse(JSON.stringify(value)) as T
}

function stripLongStrings(value: unknown): void {
  if (Array.isArray(value)) {
    for (const item of value) stripLongStrings(item)
    return
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (typeof child === 'string' && child.length > 32) {
        delete (value as Record<string, unknown>)[key]
      } else {
        stripLongStrings(child)
      }
    }
  }
}
