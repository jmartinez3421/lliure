import type { MobilityTarget } from '../exercise/mobility'
import { estimatePrescriptionSeconds } from '../exercise/prescription'
import type { Exercise } from '../exercise/types'
import type { SessionLog } from '../session/types'
import { dayNumber } from './rotation'

/** Segundos estirados por zona fina. */
export type TargetDose = ReadonlyMap<MobilityTarget, number>

/** Lo que cuenta para una zona que el ejercicio estira de paso. */
const SECONDARY = 0.5

/**
 * Tiempo estirado de verdad entre `from` y `to` días atrás (0 = hoy). Cuenta un
 * solo lado, que es como lo miden los estudios, y solo las posturas
 * mantenidas: ni lo saltado ni el trabajo dinámico suman.
 */
export function stretchedSeconds(
  sessions: readonly SessionLog[],
  exercises: readonly Exercise[],
  now: Date,
  from: number,
  to: number,
): TargetDose {
  const byId = new Map(exercises.map((item) => [item.id, item]))
  const today = dayNumber(now)
  const dose = new Map<MobilityTarget, number>()
  for (const session of sessions) {
    const age = today - dayNumber(new Date(session.startedAt))
    if (!(age >= from && age <= to)) continue
    for (const item of session.completedItems) {
      if (item.skipped || !(item.completedSets > 0)) continue
      const { mobility } = byId.get(item.exerciseId) ?? {}
      if (mobility?.role !== 'stretch') continue
      if (item.prescription.unit !== 'seconds') continue
      const seconds = item.completedSets * item.prescription.value
      mobility.targets.forEach((target, index) => {
        const share = index === 0 ? seconds : seconds * SECONDARY
        dose.set(target, (dose.get(target) ?? 0) + share)
      })
    }
  }
  return dose
}

/** Segundos que suman varias zonas finas. */
export function doseOf(
  targets: readonly MobilityTarget[],
  dose: TargetDose,
): number {
  return targets.reduce((total, target) => total + (dose.get(target) ?? 0), 0)
}

/** Si una sesión ha sido solo de estiramientos (y respirar). */
function onlyStretches(
  session: SessionLog,
  byId: ReadonlyMap<string, Exercise>,
): boolean {
  const roles = session.completedItems
    .filter((item) => !item.skipped && item.completedSets > 0)
    .map((item) => byId.get(item.exerciseId)?.mobility?.role)
  return (
    roles.includes('stretch') &&
    roles.every((role) => role === 'stretch' || role === 'breathe')
  )
}

/** Si ese día se ha hecho una sesión solo de estiramientos. */
export function stretchedOn(
  sessions: readonly SessionLog[],
  exercises: readonly Exercise[],
  day: Date,
): boolean {
  const byId = new Map(exercises.map((item) => [item.id, item]))
  return sessions.some(
    (session) =>
      dayNumber(new Date(session.startedAt)) === dayNumber(day) &&
      onlyStretches(session, byId),
  )
}

/**
 * Segundos de cada zona fina en las sesiones de movilidad de esos días, una
 * lista por sesión. Repasar todo el cuerpo con los estiramientos no cuenta:
 * eso no es trabajar una zona.
 */
export function mobilitySessions(
  sessions: readonly SessionLog[],
  exercises: readonly Exercise[],
  now: Date,
  from: number,
  to: number,
): TargetDose[] {
  const byId = new Map(exercises.map((item) => [item.id, item]))
  const today = dayNumber(now)
  return sessions.flatMap((session) => {
    const age = today - dayNumber(new Date(session.startedAt))
    if (!(age >= from && age <= to) || onlyStretches(session, byId)) return []
    const worked = new Map<MobilityTarget, number>()
    for (const item of session.completedItems) {
      if (item.skipped || !(item.completedSets > 0)) continue
      const target = byId.get(item.exerciseId)?.mobility?.targets[0]
      if (!target) continue
      const seconds = estimatePrescriptionSeconds({
        ...item.prescription,
        sets: item.completedSets,
      })
      worked.set(target, (worked.get(target) ?? 0) + seconds)
    }
    return worked.size > 0 ? [worked] : []
  })
}
