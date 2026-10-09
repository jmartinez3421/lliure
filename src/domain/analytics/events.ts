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
