import type { ActivityKind, DailyCheckIn } from '@/domain/session/types'
import type { BodyRegion } from '@/domain/shared/taxonomy'

/**
 * Factorías de check-in deterministas y anonimizadas. Los valores reproducen
 * escenarios habituales (neutro, dolor moderado, fatiga alta, bandera roja,
 * agujetas, actividad inminente y noche).
 */

const BASE_CHECKIN: DailyCheckIn = {
  id: 'fx-checkin',
  createdAt: '2026-01-15T08:00:00.000Z',
  stiffness: 0,
  fatigue: 0,
  pain: 0,
  painRegions: [],
  domsRegions: [],
  redFlags: [],
  availableMinutes: 15,
}

export function makeCheckIn(over: Partial<DailyCheckIn> = {}): DailyCheckIn {
  return { ...BASE_CHECKIN, ...over }
}

/** Check-in neutro (semáforo verde). */
export function neutralCheckIn(over: Partial<DailyCheckIn> = {}): DailyCheckIn {
  return makeCheckIn(over)
}

/** Dolor moderado (escala 0–10 → ámbar). */
export function moderatePainCheckIn(
  region: BodyRegion = 'hip-adductors',
): DailyCheckIn {
  return makeCheckIn({
    id: 'fx-checkin-pain',
    pain: 4,
    painRegions: [region],
    stiffness: 3,
  })
}

/** Fatiga alta (escala 0–10 → rojo). */
export function highFatigueCheckIn(): DailyCheckIn {
  return makeCheckIn({ id: 'fx-checkin-fatigue', fatigue: 9 })
}

/** Bandera roja que debe detener la recomendación. */
export function redFlagCheckIn(flag = 'acute-pain'): DailyCheckIn {
  return makeCheckIn({ id: 'fx-checkin-redflag', redFlags: [flag] })
}

/** Agujetas en una región concreta. */
export function domsCheckIn(region: BodyRegion = 'ankle-foot'): DailyCheckIn {
  return makeCheckIn({ id: 'fx-checkin-doms', domsRegions: [region] })
}

/** Actividad próxima (por defecto inminente). */
export function imminentActivityCheckIn(
  kind: ActivityKind,
  startsInMinutes = 45,
): DailyCheckIn {
  return makeCheckIn({
    id: 'fx-checkin-imminent',
    nextActivity: { kind, startsInMinutes },
  })
}

/** Check-in con granularidad regional (rigidez/agujetas por región). */
export function regionalReadinessCheckIn(): DailyCheckIn {
  return makeCheckIn({
    id: 'fx-checkin-regional',
    energy: 3,
    recovery: 3,
    stiffnessByRegion: { 'thoracic-spine': 4 },
    sorenessByRegion: { 'shoulder-scapula': 3 },
  })
}
