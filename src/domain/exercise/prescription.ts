import type { Prescription, PrescriptionUnit } from './types'

/** Segundos medios por repetición según la unidad (heurística de estimación). */
const SECONDS_PER_UNIT: Record<PrescriptionUnit, number> = {
  seconds: 1,
  breaths: 6,
  reps: 3,
  meters: 2,
}

/**
 * Estimación determinista de la duración de una prescripción. Es una
 * aproximación para validar y mostrar duración; no sustituye al reproductor.
 * Como él, cuenta un descanso por serie (cambiar de lado no es descansar).
 *
 * `defaultRestSeconds` se usa cuando la prescripción no declara descanso (las
 * rutinas propias usan el descanso configurado en el perfil).
 */
export function estimatePrescriptionSeconds(
  prescription: Prescription,
  defaultRestSeconds = 0,
): number {
  const { sets, value, unit, perSide } = prescription
  const restSeconds = prescription.restSeconds ?? defaultRestSeconds
  const sides = perSide ? 2 : 1
  const workSeconds = value * SECONDS_PER_UNIT[unit]
  return Math.round(sets * (sides * workSeconds + restSeconds))
}

/** Unidad canónica de cada modo de prescripción. */
export const PRESCRIPTION_UNIT_BY_MODE: Record<
  Prescription['mode'],
  PrescriptionUnit
> = {
  reps: 'reps',
  duration: 'seconds',
  breaths: 'breaths',
  distance: 'meters',
}

export function prescriptionMatchesMode(prescription: Prescription): boolean {
  return PRESCRIPTION_UNIT_BY_MODE[prescription.mode] === prescription.unit
}

/** Cambia el modo conservando el resto de la dosis y deriva la unidad. */
export function prescriptionWithMode(
  prescription: Prescription,
  mode: Prescription['mode'],
): Prescription {
  return {
    ...prescription,
    mode,
    unit: PRESCRIPTION_UNIT_BY_MODE[mode],
  }
}
