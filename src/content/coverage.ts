import type { ContentManifest } from './content-manifest'
import { sportCatalog } from '../domain/sports/catalog'
import type { EvidenceLevel, Method, SportId } from '../domain/shared/taxonomy'

const METHODS: Method[] = [
  'car',
  'dynamic',
  'static',
  'pnf',
  'isometric',
  'loaded-rom',
  'loaded-stretch',
  'eccentric',
  'foam-rolling',
  'breathing',
]

const EVIDENCE_LEVELS: EvidenceLevel[] = [
  'high',
  'moderate',
  'limited',
  'low',
  'expert-practice',
  'expert-consensus',
]

export type ContentCoverage = {
  exercises: {
    total: number
    visible: number
    duplicates: number
    missingCapacities: string[]
    missingActions: string[]
    missingPhases: string[]
    missingComplexity: string[]
    missingImpact: string[]
    missingAlternatives: string[]
    unused: string[]
    evidence: Record<EvidenceLevel, number>
  }
  sports: Array<{ id: SportId; exerciseCount: number }>
  routines: {
    total: number
    unreferencedBySport: string[]
    withLabels: number
    missingGoal: string[]
    missingLevel: string[]
  }
  methods: Array<{ id: Method; exerciseCount: number }>
}

/**
 * Reporte derivado del catálogo. No persiste nada y no conoce React: sirve
 * para vigilar la cobertura editorial y detectar huecos antes de que crezcan.
 */
export function buildContentCoverage(
  manifest: ContentManifest,
): ContentCoverage {
  const exercises = manifest.exercises
  const visible = exercises.filter((exercise) => !exercise.duplicateOf)
  const evidence = Object.fromEntries(
    EVIDENCE_LEVELS.map((level) => [level, 0]),
  ) as Record<EvidenceLevel, number>

  for (const exercise of exercises) {
    for (const reference of exercise.evidence) {
      evidence[reference.level] += 1
    }
  }

  const referencedBySport = new Set(
    sportCatalog.sports.flatMap((sport) => sport.defaultPlanIds),
  )
  const referencedExercises = new Set(
    manifest.routines.flatMap((routine) =>
      routine.items.flatMap((item) =>
        item.kind === 'exercise' ? [item.exerciseId] : [],
      ),
    ),
  )

  return {
    exercises: {
      total: exercises.length,
      visible: visible.length,
      duplicates: exercises.length - visible.length,
      missingCapacities: exercises
        .filter((exercise) => !exercise.capacities?.length)
        .map((exercise) => exercise.id),
      missingActions: exercises
        .filter((exercise) => !exercise.actions?.length)
        .map((exercise) => exercise.id),
      missingPhases: exercises
        .filter((exercise) => !exercise.phases?.length)
        .map((exercise) => exercise.id),
      missingComplexity: exercises
        .filter((exercise) => !exercise.complexity)
        .map((exercise) => exercise.id),
      missingImpact: exercises
        .filter((exercise) => !exercise.impact)
        .map((exercise) => exercise.id),
      missingAlternatives: exercises
        .filter((exercise) => !exercise.alternatives?.length)
        .map((exercise) => exercise.id),
      unused: visible
        .filter((exercise) => !referencedExercises.has(exercise.id))
        .map((exercise) => exercise.id),
      evidence,
    },
    sports: sportCatalog.sports.map((sport) => ({
      id: sport.id,
      exerciseCount: exercises.filter((exercise) =>
        exercise.sports.includes(sport.id),
      ).length,
    })),
    routines: {
      total: manifest.routines.length,
      unreferencedBySport: manifest.routines
        .filter((routine) => !referencedBySport.has(routine.id))
        .map((routine) => routine.id),
      withLabels: manifest.routines.filter((routine) =>
        routine.items.some((item) => item.kind === 'label'),
      ).length,
      missingGoal: manifest.routines
        .filter((routine) => !routine.goal)
        .map((routine) => routine.id),
      missingLevel: manifest.routines
        .filter((routine) => !routine.level)
        .map((routine) => routine.id),
    },
    methods: METHODS.map((id) => ({
      id,
      exerciseCount: exercises.filter((exercise) =>
        exercise.methods.includes(id),
      ).length,
    })),
  }
}

function formatList(title: string, ids: string[]): string[] {
  if (ids.length === 0) return [`${title}: 0`]
  return [`${title}: ${ids.length}`, ...ids.map((id) => `  - ${id}`)]
}

/** Texto legible para la CLI; sin colores ni dependencias externas. */
export function formatContentCoverage(report: ContentCoverage): string {
  const lines = [
    'Cobertura del contenido',
    '',
    `Ejercicios: ${report.exercises.total} (${report.exercises.visible} visibles, ${report.exercises.duplicates} duplicados)`,
    `Rutinas: ${report.routines.total} (${report.routines.withLabels} con labels)`,
    '',
    'Evidencia:',
    ...EVIDENCE_LEVELS.map(
      (level) => `  - ${level}: ${report.exercises.evidence[level]}`,
    ),
    '',
    'Métodos:',
    ...report.methods.map(
      (method) => `  - ${method.id}: ${method.exerciseCount}`,
    ),
    '',
    ...formatList(
      'Ejercicios sin capacities',
      report.exercises.missingCapacities,
    ),
    ...formatList('Ejercicios sin actions', report.exercises.missingActions),
    ...formatList('Ejercicios sin phases', report.exercises.missingPhases),
    ...formatList(
      'Ejercicios sin complexity',
      report.exercises.missingComplexity,
    ),
    ...formatList('Ejercicios sin impact', report.exercises.missingImpact),
    ...formatList(
      'Ejercicios sin alternatives',
      report.exercises.missingAlternatives,
    ),
    ...formatList('Ejercicios sin rutina', report.exercises.unused),
    ...formatList('Rutinas sin goal', report.routines.missingGoal),
    ...formatList('Rutinas sin level', report.routines.missingLevel),
    ...formatList(
      'Rutinas sin defaultPlanIds',
      report.routines.unreferencedBySport,
    ),
    '',
    'Deportes sin ejercicios:',
    ...report.sports
      .filter((sport) => sport.exerciseCount === 0)
      .map((sport) => `  - ${sport.id}`),
  ]

  return `${lines.join('\n')}\n`
}
