import type { Prescription } from '@/domain/exercise/types'
import type {
  CompletedSessionItem,
  SessionItem,
  SessionLog,
} from '@/domain/session/types'

/**
 * Factorías de sesión deterministas y anonimizadas. `longHistory` produce un
 * histórico largo con fechas fijas (sin `Date.now()`), útil para probar
 * agregados y rendimiento de métricas.
 */

const RX: Prescription = {
  mode: 'duration',
  sets: 2,
  value: 30,
  unit: 'seconds',
  perSide: false,
  restSeconds: 10,
}

export function makeSessionItem(exerciseId = 'fx-ankle-dynamic'): SessionItem {
  return { exerciseId, prescription: RX }
}

export function makeCompletedItem(
  over: Partial<CompletedSessionItem> = {},
): CompletedSessionItem {
  return {
    exerciseId: 'fx-ankle-dynamic',
    prescription: RX,
    completedSets: RX.sets,
    skipped: false,
    ...over,
  }
}

export function makeSessionLog(over: Partial<SessionLog> = {}): SessionLog {
  const plannedItems = over.plannedItems ?? [makeSessionItem()]
  const completedItems =
    over.completedItems ??
    plannedItems.map((item) => ({
      ...item,
      completedSets: item.prescription.sets,
      skipped: false,
    }))
  return {
    id: 'fx-session',
    startedAt: '2026-01-10T08:00:00.000Z',
    completedAt: '2026-01-10T08:12:00.000Z',
    plannedItems,
    completedItems,
    ...over,
  }
}

/** Sesión completada al 100 %. */
export function completedSession(): SessionLog {
  return makeSessionLog({ id: 'fx-session-complete' })
}

/** Sesión parcial (algunos items saltados). */
export function partialSession(): SessionLog {
  const first = makeSessionItem('fx-ankle-dynamic')
  const second = makeSessionItem('fx-hip-static')
  return makeSessionLog({
    id: 'fx-session-partial',
    plannedItems: [first, second],
    completedItems: [
      { ...first, completedSets: RX.sets, skipped: false },
      { ...second, completedSets: 0, skipped: true },
    ],
  })
}

const DAY_MS = 86_400_000
const HISTORY_BASE_MS = Date.parse('2026-01-01T08:00:00.000Z')

/** Histórico largo y determinista de `count` sesiones diarias hacia atrás. */
export function longHistory(count = 180): SessionLog[] {
  const sessions: SessionLog[] = []
  for (let index = 0; index < count; index += 1) {
    const startedMs = HISTORY_BASE_MS - index * DAY_MS
    const startedAt = new Date(startedMs).toISOString()
    const completedAt = new Date(startedMs + 10 * 60_000).toISOString()
    sessions.push(
      makeSessionLog({
        id: `fx-history-${index}`,
        startedAt,
        completedAt,
        plannedItems: [makeSessionItem('fx-ankle-dynamic')],
      }),
    )
  }
  return sessions
}
