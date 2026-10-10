import type { Method } from '../shared/taxonomy'
import type { Recommendation, RecommendationStatus } from './types'

/** Cambios de la recomendación respecto al cálculo anterior. */
export type RecommendationChange = {
  status?: { from: RecommendationStatus; to: RecommendationStatus }
  minutes?: { from: number; to: number }
  /** Ids de ejercicios que entran / salen de la rutina principal. */
  added: string[]
  removed: string[]
  /** Métodos que ahora se excluyen (y antes no). */
  excluded: Method[]
}

function primaryExerciseIds(recommendation: Recommendation): string[] {
  return (recommendation.primary?.items ?? [])
    .filter((item) => item.kind === 'exercise')
    .map((item) => item.exerciseId)
}

/** Firma estable del contenido principal (para detectar cambios reales). */
export function recommendationSignature(
  recommendation: Recommendation,
): string {
  const excluded = recommendation.excludedMethods
    .map((entry) => entry.method)
    .sort()
    .join(',')
  return [
    recommendation.status,
    recommendation.primary?.estimatedMinutes ?? 0,
    primaryExerciseIds(recommendation).join(','),
    excluded,
  ].join('|')
}

export function diffRecommendations(
  previous: Recommendation,
  next: Recommendation,
): RecommendationChange {
  const previousIds = primaryExerciseIds(previous)
  const nextIds = primaryExerciseIds(next)
  const previousSet = new Set(previousIds)
  const nextSet = new Set(nextIds)
  const previousExcluded = new Set(
    previous.excludedMethods.map((entry) => entry.method),
  )

  const previousMinutes = previous.primary?.estimatedMinutes ?? 0
  const nextMinutes = next.primary?.estimatedMinutes ?? 0

  return {
    ...(previous.status !== next.status
      ? { status: { from: previous.status, to: next.status } }
      : {}),
    ...(previousMinutes !== nextMinutes
      ? { minutes: { from: previousMinutes, to: nextMinutes } }
      : {}),
    added: nextIds.filter((id) => !previousSet.has(id)),
    removed: previousIds.filter((id) => !nextSet.has(id)),
    excluded: next.excludedMethods
      .map((entry) => entry.method)
      .filter((method) => !previousExcluded.has(method)),
  }
}

export function hasChanges(change: RecommendationChange): boolean {
  return (
    change.status !== undefined ||
    change.minutes !== undefined ||
    change.added.length > 0 ||
    change.removed.length > 0 ||
    change.excluded.length > 0
  )
}
