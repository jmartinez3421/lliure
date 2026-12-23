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

/** Dosis mínima con sentido al reducir (menos no es entrenar, es un gesto). */
const MIN_SCALED_VALUE: Record<PrescriptionUnit, number> = {
  reps: 4,
  seconds: 10,
  breaths: 1,
  meters: 5,
}

/**
 * Ajusta el volumen (series × dosis) buscando la combinación más cercana a lo
 * pedido. Redondear solo las series dejaba el nivel y la temporada sin efecto.
 * Al reducir nunca se supera la dosis original, ni al subir se baja de ella.
 * La respiración no se recorta: no es carga.
 */
export function scalePrescription(
  prescription: Prescription,
  multiplier: number,
): Prescription {
  if (multiplier === 1 || prescription.mode === 'breaths') return prescription
  const { sets, value, unit } = prescription
  const wanted = sets * value * multiplier
  const step = unit === 'seconds' ? 5 : 1
  const valueFor = (candidateSets: number): number => {
    const rounded = Math.round(wanted / candidateSets / step) * step
    return multiplier < 1
      ? Math.min(value, Math.max(MIN_SCALED_VALUE[unit], rounded))
      : Math.max(value, rounded)
  }
  let best = { sets, value: valueFor(sets) }
  for (let candidate = sets - 1; candidate >= 1; candidate -= 1) {
    if (multiplier > 1) break
    const option = { sets: candidate, value: valueFor(candidate) }
    const error = Math.abs(option.sets * option.value - wanted)
    if (error < Math.abs(best.sets * best.value - wanted)) best = option
  }
  return { ...prescription, ...best }
}
