import type { UserSportProfile } from '../sports/types'
import type { MobilityMoment } from './context'
import type { RecommendationPolicy } from './policy'
import type { BodyRegion, Goal, Timing } from '../shared/taxonomy'
import type { RoutineTemplate } from '../routine/types'
import { routineGoalFor, routineLevelFor } from '../routine/structure'

const MOMENT_TIMING: Record<MobilityMoment, Timing[]> = {
  morning: ['morning'],
  'pre-workout': ['pre-workout', 'pre-crossfit', 'pre-combat'],
  'post-workout': ['post-workout'],
  evening: ['night', 'evening'],
  standalone: ['dedicated'],
}

export type TemplateMatchInput = {
  templates: RoutineTemplate[]
  eligibleExerciseIds: Set<string>
  primaryGoal: Goal
  targetRegions: Set<BodyRegion>
  targetMinutes: number
  moment: MobilityMoment
  level: UserSportProfile['level']
  policy: RecommendationPolicy
  /** Si hay una próxima actividad, se prefieren sus planes por defecto. */
  hasActivity: boolean
  preferredTemplateIds: Set<string>
  /** Rutinas hechas hace poco: se dejan descansar para no repetir. */
  recentTemplateIds?: Set<string>
}

/**
 * Elige una rutina curada que encaje con el contexto. Es una función pura:
 * no conoce React, persistencia ni el motor. Si no hay una coincidencia
 * suficientemente buena, el motor genera la rutina como hasta ahora.
 */
export function matchRoutineTemplate(
  input: TemplateMatchInput,
): RoutineTemplate | undefined {
  const {
    templates,
    eligibleExerciseIds,
    primaryGoal,
    targetRegions,
    targetMinutes,
    moment,
    level,
    policy,
    hasActivity,
    preferredTemplateIds,
    recentTemplateIds,
  } = input
  if (!hasActivity) return undefined
  const allowedTiming = MOMENT_TIMING[moment]
  const preferredOrder = [...preferredTemplateIds]
  let best: { template: RoutineTemplate; score: number } | undefined

  for (const template of templates) {
    if (template.deprecated) continue
    if (recentTemplateIds?.has(template.id)) continue
    if (
      preferredTemplateIds.size > 0 &&
      !preferredTemplateIds.has(template.id)
    ) {
      continue
    }
    const exerciseItems = template.items.filter(
      (item) => item.kind === 'exercise',
    )
    if (exerciseItems.length === 0) continue
    if (
      !exerciseItems.every((item) => eligibleExerciseIds.has(item.exerciseId))
    ) {
      continue
    }
    if (!template.timing.some((timing) => allowedTiming.includes(timing))) {
      continue
    }
    const tolerance = Math.max(
      3,
      Math.round(targetMinutes * policy.templateTimeTolerance),
    )
    if (Math.abs(template.estimatedMinutes - targetMinutes) > tolerance) {
      continue
    }

    let score = 0
    if (routineGoalFor(template) === primaryGoal) score += 4
    if (routineLevelFor(template) === level) score += 1
    if (template.timing.some((timing) => allowedTiming.includes(timing))) {
      score += 1
    }
    if (template.regions.some((region) => targetRegions.has(region))) {
      score += 3
    }
    const distance = Math.abs(template.estimatedMinutes - targetMinutes)
    score += Math.max(0, 2 - distance / Math.max(1, targetMinutes * 2))
    if (score < policy.templateMatchMinScore) continue
    // Los planes del deporte van de más a menos específico: un RAMP genérico no
    // debe ganar a la preparación propia solo por compartir objetivo.
    const position = preferredOrder.indexOf(template.id)
    if (position >= 0) {
      score +=
        policy.templateSpecificityWeight *
        (1 - position / preferredOrder.length)
    }
    if (!best || score > best.score) best = { template, score }
  }

  return best?.template
}
