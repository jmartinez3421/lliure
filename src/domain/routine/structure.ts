import type { Exercise } from '../exercise/types'
import type {
  RoutineItem,
  RoutineKind,
  RoutineLevel,
  RoutineTemplate,
} from './types'
import type { SessionPhase } from '../sports/types'
import type { BodyRegion, Goal } from '../shared/taxonomy'
import { estimateRoutineMinutes } from './duration'

export type RoutinePhaseGroup = {
  phase: SessionPhase
  items: RoutineItem[]
  estimatedMinutes: number
}

const GOAL_BY_REGION: Record<BodyRegion, Goal> = {
  'ankle-foot': 'ankle-dorsiflexion',
  knee: 'knee-control',
  'hip-adductors': 'hip-rotation',
  'thoracic-spine': 'thoracic-rotation',
  'shoulder-scapula': 'shoulder-flexion',
  'wrist-elbow': 'wrist-extension',
  neck: 'neck-control',
  'full-body': 'general-mobility',
}

const WARMUP_KINDS: RoutineKind[] = [
  'pre-workout',
  'pre-crossfit',
  'pre-combat',
]

const COOLDOWN_KINDS: RoutineKind[] = ['night', 'recovery']

/**
 * Fase efectiva de un item. El contenido puede declararla; si no, se usa la
 * primera fase del ejercicio o un fallback conservador por tipo de rutina.
 * Nunca devuelve `undefined`: el reproductor y el detalle necesitan agrupar.
 */
export function routinePhaseForItem(
  item: RoutineItem,
  exerciseById: ReadonlyMap<string, Exercise>,
  kind: RoutineKind,
): SessionPhase {
  if (item.phase) return item.phase
  if (item.kind === 'exercise') {
    const exercise = exerciseById.get(item.exerciseId)
    const phase = exercise?.phases?.[0]
    if (phase) return phase
  }
  if (WARMUP_KINDS.includes(kind)) return 'mobilise'
  if (COOLDOWN_KINDS.includes(kind)) return 'cooldown'
  return 'main'
}

/** Agrupa fases consecutivas sin reordenar la rutina. */
export function groupRoutineByPhase(
  items: RoutineItem[],
  exerciseById: ReadonlyMap<string, Exercise>,
  kind: RoutineKind,
): RoutinePhaseGroup[] {
  const groups: RoutinePhaseGroup[] = []
  for (const item of items) {
    const phase = routinePhaseForItem(item, exerciseById, kind)
    const last = groups[groups.length - 1]
    if (last && last.phase === phase) {
      last.items.push(item)
      last.estimatedMinutes = estimateRoutineMinutes(last.items)
    } else {
      groups.push({
        phase,
        items: [item],
        estimatedMinutes: estimateRoutineMinutes([item]),
      })
    }
  }
  return groups
}

/** Objetivo explícito o inferido de la primera región de la rutina. */
export function routineGoalFor(template: RoutineTemplate): Goal {
  if (template.goal) return template.goal
  const region = template.regions[0]
  return region ? GOAL_BY_REGION[region] : 'general-mobility'
}

/** Nivel explícito o inferido del contexto de la rutina. */
export function routineLevelFor(template: RoutineTemplate): RoutineLevel {
  if (template.level) return template.level
  if (WARMUP_KINDS.includes(template.kind)) return 'intermediate'
  if (template.kind === 'focus') return 'intermediate'
  if (
    template.kind === 'morning' ||
    template.kind === 'night' ||
    template.kind === 'recovery' ||
    template.kind === 'mobility' ||
    template.kind === 'universal' ||
    template.kind === 'post-workout'
  ) {
    return 'beginner'
  }
  return 'intermediate'
}
