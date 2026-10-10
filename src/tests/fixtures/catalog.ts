import type { Exercise, Prescription } from '@/domain/exercise/types'
import type { RecommendationCatalog } from '@/domain/recommendation/types'
import type { RoutineTemplate } from '@/domain/routine/types'

/**
 * Catálogo mínimo, determinista y anonimizado para tests. No pretende cubrir el
 * contenido real (94 ejercicios); solo ofrecer candidatos estables por región,
 * método y equipo para ejercitar el motor sin depender de `@/content`.
 */
function rx(over: Partial<Prescription> = {}): Prescription {
  return {
    mode: 'duration',
    sets: 2,
    value: 30,
    unit: 'seconds',
    perSide: false,
    restSeconds: 10,
    ...over,
  }
}

type ExerciseSeed = Partial<Exercise> & Pick<Exercise, 'id'>

function makeExercise(seed: ExerciseSeed): Exercise {
  const { id } = seed
  return {
    id,
    slug: seed.slug ?? id,
    version: seed.version ?? 1,
    name: seed.name ?? { es: id, ca: id, en: id },
    aliases: seed.aliases ?? [],
    summary: seed.summary ?? { es: id, ca: id, en: id },
    regions: seed.regions ?? ['full-body'],
    movements: seed.movements ?? [],
    methods: seed.methods ?? ['dynamic'],
    goals: seed.goals ?? [],
    sports: seed.sports ?? ['general'],
    timing: seed.timing ?? ['dedicated'],
    equipment: seed.equipment ?? ['none'],
    capacities: seed.capacities,
    actions: seed.actions,
    phases: seed.phases,
    unilateral: seed.unilateral,
    impact: seed.impact,
    complexity: seed.complexity,
    alternatives: seed.alternatives,
    instructions: seed.instructions ?? { es: ['x'], ca: ['x'], en: ['x'] },
    cues: seed.cues ?? { es: ['x'], ca: ['x'], en: ['x'] },
    commonMistakes: seed.commonMistakes ?? { es: ['x'], ca: ['x'], en: ['x'] },
    regressions: seed.regressions ?? [],
    progressions: seed.progressions ?? [],
    stopSignals: seed.stopSignals ?? { es: ['x'], ca: ['x'], en: ['x'] },
    contraindicationTags: seed.contraindicationTags ?? [],
    defaultPrescription: seed.defaultPrescription ?? rx(),
    evidence: seed.evidence ?? [{ level: 'expert-consensus' }],
    media: seed.media ?? [],
    externalResources: seed.externalResources,
  }
}

/** Ejercicios de prueba: uno por región/método representativo. */
export const fixtureExercises: Exercise[] = [
  makeExercise({
    id: 'fx-ankle-dynamic',
    regions: ['ankle-foot'],
    methods: ['dynamic'],
    goals: ['ankle-dorsiflexion'],
    equipment: ['none'],
  }),
  makeExercise({
    id: 'fx-ankle-eccentric',
    regions: ['ankle-foot'],
    methods: ['eccentric'],
    goals: ['ankle-dorsiflexion', 'end-range-strength'],
    equipment: ['none'],
  }),
  makeExercise({
    id: 'fx-hip-static',
    regions: ['hip-adductors'],
    methods: ['static'],
    goals: ['adductor-length'],
    equipment: ['none'],
  }),
  makeExercise({
    id: 'fx-hip-loaded-rom',
    regions: ['hip-adductors'],
    methods: ['loaded-rom'],
    goals: ['hip-rotation', 'end-range-strength'],
    equipment: ['band'],
  }),
  makeExercise({
    id: 'fx-thoracic-dynamic',
    regions: ['thoracic-spine'],
    methods: ['dynamic'],
    goals: ['thoracic-rotation'],
    equipment: ['none'],
  }),
  makeExercise({
    id: 'fx-shoulder-loaded-rom',
    regions: ['shoulder-scapula'],
    methods: ['loaded-rom'],
    goals: ['shoulder-flexion', 'scapular-control'],
    equipment: ['band'],
  }),
  makeExercise({
    id: 'fx-wrist-car',
    regions: ['wrist-elbow'],
    methods: ['car'],
    goals: ['wrist-extension'],
    equipment: ['none'],
  }),
  makeExercise({
    id: 'fx-neck-isometric',
    regions: ['neck'],
    methods: ['isometric'],
    goals: ['neck-control'],
    equipment: ['none'],
  }),
  makeExercise({
    id: 'fx-knee-eccentric',
    regions: ['knee'],
    methods: ['eccentric'],
    goals: ['knee-control', 'end-range-strength'],
    equipment: ['none'],
  }),
  makeExercise({
    id: 'fx-fullbody-breathing',
    regions: ['full-body'],
    methods: ['breathing'],
    goals: ['recovery', 'general-mobility'],
    equipment: ['none'],
  }),
]

const fixtureRoutineItems = [
  {
    kind: 'exercise' as const,
    exerciseId: 'fx-ankle-dynamic',
    prescription: rx(),
  },
  {
    kind: 'exercise' as const,
    exerciseId: 'fx-hip-static',
    prescription: rx(),
  },
]

/** Plantilla de prueba mínima. */
export const fixtureRoutines: RoutineTemplate[] = [
  {
    id: 'fx-routine',
    slug: 'fx-routine',
    version: 1,
    name: {
      es: 'Rutina de prueba',
      ca: 'Rutina de prova',
      en: 'Fixture routine',
    },
    summary: { es: 'Prueba', ca: 'Prova', en: 'Fixture' },
    kind: 'mobility',
    regions: ['ankle-foot', 'hip-adductors'],
    timing: ['dedicated'],
    estimatedMinutes: 5,
    equipment: ['none'],
    items: fixtureRoutineItems,
    evidence: [{ level: 'expert-consensus' }],
    safetyNotes: {
      es: ['Sin dolor agudo'],
      ca: ['Sense dolor agut'],
      en: ['No sharp pain'],
    },
  },
]

export const fixtureCatalog: RecommendationCatalog = {
  exercises: fixtureExercises,
  routines: fixtureRoutines,
}
