/**
 * Pesos del scoring del recomendador. Viven en un único módulo para poder
 * ajustarlos y testearlos sin tocar el motor. Son decisiones de producto.
 */
export type ScoringWeights = {
  sportDemandMatch: number
  nextSessionMatch: number
  userNeedMatch: number
  goalMatch: number
  phaseFit: number
  preferenceAndAdherence: number
  noveltyWithoutRandomness: number
  equipmentAndEnvironmentFit: number
}

export const SCORING_VERSION = '1.0.0'

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  sportDemandMatch: 0.25,
  nextSessionMatch: 0.2,
  userNeedMatch: 0.18,
  goalMatch: 0.12,
  phaseFit: 0.1,
  preferenceAndAdherence: 0.07,
  noveltyWithoutRandomness: 0.05,
  equipmentAndEnvironmentFit: 0.03,
}

/** Suma de pesos (para validar que configuraciones sigan siendo comparables). */
export function scoringWeightSum(weights: ScoringWeights): number {
  return Object.values(weights).reduce((sum, value) => sum + value, 0)
}
