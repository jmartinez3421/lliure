import { estimatePrescriptionSeconds } from '../exercise/prescription'
import type { Exercise, Prescription } from '../exercise/types'
import type { RoutineItem } from '../routine/types'
import type { MobilityMoment } from './context'
import type { RecommendationPolicy } from './policy'

/** Papel de un ejercicio en la sesión: preparar, trabajar o soltar. */
export type SessionBlock = 'prepare' | 'work' | 'settle'

/** Estructura de la sesión: un momento del día o un día de recuperación. */
export type SessionShape = MobilityMoment | 'recovery'

/**
 * Orden en que se eligen los bloques. El primero lleva el núcleo. Con poco
 * tiempo se queda lo esencial; con más, se completa sin perder el equilibrio.
 */
const BLOCK_PATTERNS: Record<SessionShape, SessionBlock[]> = {
  standalone: [
    'work',
    'prepare',
    'work',
    'settle',
    'prepare',
    'work',
    'prepare',
    'work',
  ],
  'pre-workout': ['prepare', 'work', 'prepare', 'prepare', 'work'],
  morning: ['prepare', 'prepare', 'work', 'prepare', 'settle'],
  'post-workout': ['settle', 'prepare', 'settle', 'settle'],
  evening: ['settle', 'prepare', 'settle', 'settle', 'prepare'],
  recovery: ['settle', 'prepare', 'prepare', 'settle', 'prepare', 'work'],
}

/** Bloques de reserva cuando el que toca se ha quedado sin candidatos. */
const FALLBACK: Record<SessionBlock, SessionBlock[]> = {
  prepare: ['prepare', 'work', 'settle'],
  work: ['work', 'prepare', 'settle'],
  settle: ['settle', 'prepare', 'work'],
}

export function blockOf(exercise: Exercise): SessionBlock {
  const phases = exercise.phases ?? []
  if (exercise.methods.includes('static') && phases.includes('cooldown')) {
    return 'settle'
  }
  if (phases.includes('raise') || phases.includes('mobilise')) return 'prepare'
  const works =
    phases.includes('main') ||
    phases.includes('potentiate') ||
    phases.includes('activate')
  if (works || phases.length === 0) return 'work'
  return 'settle'
}

/** Bloque del que sale el núcleo en cada tipo de sesión. */
export function coreBlock(shape: SessionShape): SessionBlock {
  return BLOCK_PATTERNS[shape][0]
}

export function isImpact(exercise: Exercise): boolean {
  return exercise.impact === 'moderate' || exercise.impact === 'high'
}

function isEccentric(exercise: Exercise): boolean {
  return exercise.methods.includes('eccentric')
}

/** Respiración guiada pura (el dead bug respirado es trabajo de tronco). */
function isBreathing(exercise: Exercise): boolean {
  return exercise.methods.every((method) => method === 'breathing')
}

/** Parecido entre dos ejercicios (0–1): zona principal, método y objetivo. */
export function similarity(a: Exercise, b: Exercise): number {
  const sameRegion = a.regions[0] === b.regions[0] ? 0.5 : 0
  const sameMethod = a.methods.some((item) => b.methods.includes(item))
    ? 0.25
    : 0
  const sameGoal = a.goals.some((item) => b.goals.includes(item)) ? 0.25 : 0
  return sameRegion + sameMethod + sameGoal
}

export type Candidate = { exercise: Exercise; score: number }

function redundancy(exercise: Exercise, chosen: Exercise[]): number {
  return chosen.reduce((total, other) => total + similarity(exercise, other), 0)
}

/** Mejor candidato descontando lo que ya aporta la selección. */
function pickBest(
  candidates: Candidate[],
  chosen: Exercise[],
  policy: RecommendationPolicy,
): Candidate | undefined {
  let best: { candidate: Candidate; value: number } | undefined
  for (const candidate of candidates) {
    const value =
      candidate.score -
      policy.redundancyPenalty * redundancy(candidate.exercise, chosen)
    if (!best || value > best.value) best = { candidate, value }
  }
  return best?.candidate
}

/**
 * Núcleo del objetivo: pocos ejercicios, estables en el tiempo y distintos
 * entre sí, que se repiten cada pocos días para poder progresar.
 */
export function selectCore(
  candidates: Candidate[],
  policy: RecommendationPolicy,
): Set<string> {
  const chosen: Exercise[] = []
  while (chosen.length < policy.coreSize) {
    const next = pickBest(
      candidates.filter(({ exercise }) => !chosen.includes(exercise)),
      chosen,
      policy,
    )
    if (!next) break
    chosen.push(next.exercise)
  }
  return new Set(chosen.map((exercise) => exercise.id))
}

export type ComposeInput = {
  /** Candidatos seguros, de mayor a menor puntuación. */
  candidates: Candidate[]
  coreIds: Set<string>
  shape: SessionShape
  targetSeconds: number
  /** Dosis del día de un ejercicio (nivel, precaución y descanso). */
  doseFor: (exercise: Exercise) => Prescription
  /** Si puede completar el tiempo con una serie más (nunca con precaución). */
  canAddSets: boolean
  policy: RecommendationPolicy
}

type Choice = { exercise: Exercise; prescription: Prescription }

/**
 * Compone la sesión eligiendo un ejercicio por bloque: respeta la estructura,
 * alterna zonas y métodos, limita el núcleo y el impacto y para al cubrir el
 * tiempo. Recibe solo candidatos que ya han pasado la seguridad.
 */
export function composeSession(input: ComposeInput): RoutineItem[] {
  const { candidates, coreIds, shape, targetSeconds, doseFor, policy } = input
  const pattern = BLOCK_PATTERNS[shape]
  const limit = targetSeconds * policy.routineOverflowFactor
  const enough = targetSeconds * policy.routineFillFactor
  const choices: Choice[] = []
  const maxExercises = Math.min(
    policy.maxExercises,
    Math.max(
      policy.minExercises,
      Math.round((targetSeconds / 60) * policy.exercisesPerMinute),
    ),
  )
  let seconds = 0

  const nextFor = (block: SessionBlock): Candidate | undefined => {
    const chosen = choices.map((choice) => choice.exercise)
    const coreCount = chosen.filter(({ id }) => coreIds.has(id)).length
    const hasImpact = chosen.some(isImpact)
    const hasBreathing = chosen.some(isBreathing)
    const eccentricFull =
      chosen.filter(isEccentric).length >= policy.maxEccentricPerSession
    const available = candidates.filter(({ exercise }) => {
      if (chosen.includes(exercise)) return false
      if (hasImpact && isImpact(exercise)) return false
      if (hasBreathing && isBreathing(exercise)) return false
      if (eccentricFull && isEccentric(exercise)) return false
      if (choices.length < policy.minExercises) return true
      return seconds + estimatePrescriptionSeconds(doseFor(exercise)) <= limit
    })
    const accessories = available.filter(
      ({ exercise }) => !coreIds.has(exercise.id),
    )
    const open =
      coreCount >= policy.maxCorePerSession && accessories.length > 0
        ? accessories
        : available
    for (const option of FALLBACK[block]) {
      const best = pickBest(
        open.filter(({ exercise }) => blockOf(exercise) === option),
        chosen,
        policy,
      )
      if (best) return best
    }
    return undefined
  }

  while (choices.length < maxExercises) {
    if (choices.length >= policy.minExercises && seconds >= enough) break
    const next = nextFor(pattern[choices.length % pattern.length])
    if (!next) break
    const prescription = doseFor(next.exercise)
    choices.push({ exercise: next.exercise, prescription })
    seconds += estimatePrescriptionSeconds(prescription)
  }

  // Si sobra tiempo, mejor una serie más (primero al trabajo principal) que
  // otro ejercicio suelto.
  if (input.canAddSets) {
    const byPriority = [
      ...choices.filter(({ exercise }) => blockOf(exercise) === 'work'),
      ...choices.filter(({ exercise }) => blockOf(exercise) !== 'work'),
    ].filter(({ exercise }) => !isImpact(exercise))
    for (let round = 0; round < policy.maxExtraSets; round += 1) {
      for (const choice of byPriority) {
        const { prescription } = choice
        const extra = estimatePrescriptionSeconds({ ...prescription, sets: 1 })
        if (seconds >= enough) break
        if (prescription.sets >= policy.maxSets || seconds + extra > limit) {
          continue
        }
        choice.prescription = { ...prescription, sets: prescription.sets + 1 }
        seconds += extra
      }
    }
  }

  return choices.map(({ exercise, prescription }) => ({
    kind: 'exercise',
    exerciseId: exercise.id,
    prescription,
  }))
}
