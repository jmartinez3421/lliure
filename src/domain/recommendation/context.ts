import type { BodyRegion, Goal } from '../shared/taxonomy'
import type { DailyCheckIn } from '../session/types'
import { toPainFlags, type PainFlag } from '../safety/pain'

/** Momento del día en el que se pide la sesión. */
export type MobilityMoment =
  'morning' | 'pre-workout' | 'post-workout' | 'evening' | 'standalone'

/** Readiness por región (0–5). Valores ausentes = sin dato. */
export type RegionalReadiness = {
  stiffness: Partial<Record<BodyRegion, number>>
  soreness: Partial<Record<BodyRegion, number>>
}

export type RecommendationReadiness = {
  /** Energía percibida (1–5). */
  energy: number
  /** Recuperación percibida (1–5). */
  perceivedRecovery: number
  /** Dolor en la escala de seguridad (0–10). */
  pain: number
  /** Fatiga en la escala de seguridad (0–10). */
  fatigue: number
  /** Rigidez global (0–10). */
  stiffness: number
  regional: RegionalReadiness
}

/**
 * Contexto normalizado que consume el recomendador. Se deriva del check-in y
 * del momento; centraliza la conversión de escalas y la normalización de
 * banderas para que el motor no las repita.
 */
export type RecommendationContext = {
  readiness: RecommendationReadiness
  painFlags: PainFlag[]
  moment: MobilityMoment
  availableMinutes: number
  /** Objetivo declarado por el usuario que mejor encaja con el contexto. */
  preferredGoal?: Goal
}

const SORENESS_FROM_DOMS = 3
const STIFFNESS_FROM_PAIN_REGIONS = 3

/** Construye la readiness regional a partir de datos estructurados o legados. */
export function buildRegionalReadiness(
  checkIn: DailyCheckIn,
): RegionalReadiness {
  const stiffness: Partial<Record<BodyRegion, number>> = {
    ...checkIn.stiffnessByRegion,
  }
  const soreness: Partial<Record<BodyRegion, number>> = {
    ...checkIn.sorenessByRegion,
  }
  for (const region of checkIn.domsRegions) {
    soreness[region] = Math.max(soreness[region] ?? 0, SORENESS_FROM_DOMS)
  }
  for (const region of checkIn.painRegions) {
    // Las regiones con dolor mantienen prioridad de trabajo suave/control.
    stiffness[region] = Math.max(
      stiffness[region] ?? 0,
      STIFFNESS_FROM_PAIN_REGIONS,
    )
  }
  return { stiffness, soreness }
}

/** Momento inferido a partir de la hora y de si hay una sesión próxima. */
export function inferMoment(
  hour: number,
  hasActivity: boolean,
  imminent: boolean,
  nightHourStart: number,
  nightHourEnd: number,
): MobilityMoment {
  const isNight = hour >= nightHourStart || hour < nightHourEnd
  if (hasActivity && imminent) return 'pre-workout'
  if (hasActivity) return 'standalone'
  if (isNight) return 'evening'
  if (hour < 11) return 'morning'
  return 'standalone'
}

export function buildRecommendationContext(
  checkIn: DailyCheckIn,
  now: Date,
  options: {
    imminent: boolean
    nightHourStart: number
    nightHourEnd: number
  },
): RecommendationContext {
  return {
    readiness: {
      energy: checkIn.energy ?? 3,
      perceivedRecovery: checkIn.recovery ?? 3,
      pain: checkIn.pain,
      fatigue: checkIn.fatigue,
      stiffness: checkIn.stiffness,
      regional: buildRegionalReadiness(checkIn),
    },
    painFlags: toPainFlags(checkIn.redFlags),
    moment: inferMoment(
      now.getHours(),
      checkIn.nextActivity !== undefined,
      options.imminent,
      options.nightHourStart,
      options.nightHourEnd,
    ),
    availableMinutes: checkIn.availableMinutes,
  }
}
