import type { BodyRegion, Goal } from '../shared/taxonomy'

/**
 * Regiones corporales asociadas a cada objetivo declarado. Lo usa el motor de
 * recomendación (para elegir regiones objetivo) y la capa de programas (para
 * derivar el foco de un programa sin duplicar el mapeo).
 */
export const GOAL_REGIONS: Record<Goal, BodyRegion[]> = {
  'ankle-dorsiflexion': ['ankle-foot'],
  'hip-rotation': ['hip-adductors'],
  'adductor-length': ['hip-adductors'],
  'thoracic-extension': ['thoracic-spine'],
  'thoracic-rotation': ['thoracic-spine'],
  'shoulder-flexion': ['shoulder-scapula'],
  'shoulder-external-rotation': ['shoulder-scapula'],
  'scapular-control': ['shoulder-scapula'],
  'wrist-extension': ['wrist-elbow'],
  'neck-control': ['neck'],
  'knee-control': ['knee'],
  'end-range-strength': [],
  recovery: ['full-body'],
  'general-mobility': ['full-body'],
}

/**
 * Regiones **específicas** de un objetivo. Excluye `full-body`, que no es un
 * foco concreto (p. ej. un programa de movilidad general no descarta nada).
 */
export function regionsForGoal(goal: Goal): BodyRegion[] {
  return GOAL_REGIONS[goal].filter((region) => region !== 'full-body')
}
