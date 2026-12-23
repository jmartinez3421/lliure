import type {
  ExternalResourceStatus,
  ExternalResourceType,
  Prescription,
} from '../domain/exercise/types'
import {
  estimatePrescriptionSeconds,
  prescriptionMatchesMode,
} from '../domain/exercise/prescription'
import type { LocalizedList, LocalizedText } from '../domain/shared/localized'
import type { RoutineTemplate } from '../domain/routine/types'
import type { ContentManifest } from './content-manifest'

/** Tipos y estados válidos de un recurso externo. */
export const RESOURCE_TYPES: ExternalResourceType[] = [
  'video',
  'playlist',
  'article',
  'exercise-page',
  'exercise-category',
  'hospital-patient-info',
  'pdf-handout',
]

export const RESOURCE_STATUSES: ExternalResourceStatus[] = [
  'validated',
  'candidate',
  'needs-review',
]

/** Términos que la revisión editorial prohíbe (claims no respaldados). */
export const BANNED_PHRASES = [
  'desbloquear',
  'realinear',
  'detox',
  'desintoxicar',
  'eliminar lactato',
  'romper fascia',
  'previene lesiones',
  'previene lesion',
  'prevents injury',
  'prevents injuries',
  'garantiza',
  'guaranteed',
] as const

function collectText(text?: LocalizedText): string[] {
  if (!text) return []
  return [text.es, text.ca, text.en].filter((value): value is string =>
    Boolean(value),
  )
}

function collectList(list?: LocalizedList): string[] {
  if (!list) return []
  return [list.es, list.ca, list.en]
    .flat()
    .filter((value): value is string => Boolean(value))
}

export type ContentIssueLevel = 'error' | 'warning'

export type ContentIssue = {
  level: ContentIssueLevel
  code: string
  message: string
  ref?: string
}

const MAX_ROUTINE_MINUTES = 60
/** Desvío admitido entre la duración declarada y la suma de sus dosis. */
const ROUTINE_DURATION_SLACK = 0.2
const ROUTINE_DURATION_SLACK_MINUTES = 1.5
/** Proporción máxima de ejercicios compartidos entre dos rutinas (Jaccard). */
export const MAX_ROUTINE_OVERLAP = 0.45

function routineExerciseIds(routine: RoutineTemplate): Set<string> {
  return new Set(
    routine.items.flatMap((item) =>
      item.kind === 'exercise' ? [item.exerciseId] : [],
    ),
  )
}

/** Ejercicios comunes sobre el total de ambas rutinas (0–1). */
export function routineOverlap(a: RoutineTemplate, b: RoutineTemplate): number {
  const idsA = routineExerciseIds(a)
  const idsB = routineExerciseIds(b)
  const shared = [...idsA].filter((id) => idsB.has(id)).length
  const total = idsA.size + idsB.size - shared
  return total === 0 ? 0 : shared / total
}

/**
 * Valida el contenido de forma determinista. Debe ser la única fuente de
 * verdad: el script `content:validate` rompe el build si hay errores.
 */
export function validateContent(manifest: ContentManifest): ContentIssue[] {
  const issues: ContentIssue[] = []

  const add = (
    level: ContentIssueLevel,
    code: string,
    message: string,
    ref?: string,
  ) => {
    issues.push({ level, code, message, ref })
  }

  const slugsByScope: Record<
    'exercise' | 'routine' | 'assessment',
    Set<string>
  > = {
    exercise: new Set<string>(),
    routine: new Set<string>(),
    assessment: new Set<string>(),
  }
  const registerSlug = (
    scope: 'exercise' | 'routine' | 'assessment',
    slug: string,
    ref: string,
  ) => {
    const scopeSlugs = slugsByScope[scope]
    if (!slug.trim()) add('error', 'missing-slug', 'Slug vacío', ref)
    if (scopeSlugs.has(slug)) {
      add('error', 'duplicate-slug', `Slug duplicado en ${scope}: ${slug}`, ref)
    }
    scopeSlugs.add(slug)
  }

  const validatePrescription = (prescription: Prescription, ref: string) => {
    if (!Number.isInteger(prescription.sets) || prescription.sets < 1) {
      add('error', 'invalid-sets', 'sets debe ser un entero >= 1', ref)
    }
    if (!(prescription.value > 0)) {
      add('error', 'invalid-value', 'value debe ser > 0', ref)
    }
    if (!prescriptionMatchesMode(prescription)) {
      add(
        'error',
        'prescription-mode-mismatch',
        `mode ${prescription.mode} no coincide con unit ${prescription.unit}`,
        ref,
      )
    }
    if (prescription.targetRpe) {
      const [min, max] = prescription.targetRpe
      if (min > max || min < 0 || max > 10) {
        add(
          'error',
          'invalid-rpe',
          'targetRpe debe cumplir 0 <= min <= max <= 10',
          ref,
        )
      }
    }
  }

  const exerciseIds = new Set<string>()

  const requireText = (
    text: LocalizedText | undefined,
    ref: string,
    field: string,
  ) => {
    if (!text?.ca?.trim()) {
      add(
        'error',
        'missing-translation',
        `Falta traducción (ca) en ${field}`,
        ref,
      )
    }
    if (!text?.en?.trim()) {
      add(
        'error',
        'missing-translation',
        `Falta traducción (en) en ${field}`,
        ref,
      )
    }
  }

  const requireList = (
    list: LocalizedList | undefined,
    ref: string,
    field: string,
  ) => {
    if (!list?.ca || list.ca.length === 0) {
      add(
        'error',
        'missing-translation',
        `Falta traducción (ca) en ${field}`,
        ref,
      )
    }
    if (!list?.en || list.en.length === 0) {
      add(
        'error',
        'missing-translation',
        `Falta traducción (en) en ${field}`,
        ref,
      )
    }
  }

  for (const exercise of manifest.exercises) {
    const ref = `exercise:${exercise.id}`
    if (exerciseIds.has(exercise.id)) {
      add(
        'error',
        'duplicate-id',
        `Id de ejercicio duplicado: ${exercise.id}`,
        ref,
      )
    }
    exerciseIds.add(exercise.id)
    registerSlug('exercise', exercise.slug, ref)

    if (exercise.version < 1) {
      add('error', 'invalid-version', 'version debe ser >= 1', ref)
    }
    if (!exercise.name.es.trim()) {
      add('error', 'missing-es-name', 'Falta el nombre en español', ref)
    }
    if (exercise.regions.length === 0) {
      add('error', 'missing-region', 'Sin regiones asignadas', ref)
    }
    if (exercise.methods.length === 0) {
      add('error', 'missing-method', 'Sin métodos asignados', ref)
    }
    if (exercise.instructions.es.length === 0) {
      add('error', 'missing-instructions', 'Sin instrucciones en español', ref)
    }
    if (exercise.evidence.length === 0) {
      add('warning', 'missing-evidence', 'Sin referencia de evidencia', ref)
    }
    if (exercise.stopSignals.es.length === 0) {
      add('warning', 'missing-stop-signals', 'Sin señales de parada', ref)
    }
    requireText(exercise.summary, ref, 'summary')
    requireList(exercise.instructions, ref, 'instructions')
    requireList(exercise.cues, ref, 'cues')
    requireList(exercise.commonMistakes, ref, 'commonMistakes')
    requireList(exercise.stopSignals, ref, 'stopSignals')
    validatePrescription(exercise.defaultPrescription, ref)

    for (const resource of exercise.externalResources ?? []) {
      if (!/^https?:\/\//.test(resource.url)) {
        add(
          'error',
          'invalid-resource-url',
          `URL de recurso inválida: ${resource.url}`,
          ref,
        )
      }
      if (!resource.source.trim()) {
        add(
          'error',
          'missing-resource-source',
          'Recurso externo sin fuente',
          ref,
        )
      }
      if (!RESOURCE_TYPES.includes(resource.type)) {
        add(
          'error',
          'invalid-resource-type',
          `Tipo de recurso inválido: ${resource.type}`,
          ref,
        )
      }
      if (!RESOURCE_STATUSES.includes(resource.status)) {
        add(
          'error',
          'invalid-resource-status',
          `Estado de recurso inválido: ${resource.status}`,
          ref,
        )
      }
    }
  }

  for (const exercise of manifest.exercises) {
    const ref = `exercise:${exercise.id}`
    const refs = [...exercise.regressions, ...exercise.progressions]
    for (const relatedId of refs) {
      if (!exerciseIds.has(relatedId)) {
        add(
          'error',
          'unknown-exercise-ref',
          `Referencia a ejercicio inexistente: ${relatedId}`,
          ref,
        )
      }
      if (relatedId === exercise.id) {
        add(
          'error',
          'self-reference',
          'Un ejercicio no puede referenciarse a sí mismo',
          ref,
        )
      }
    }
    for (const alternativeId of exercise.alternatives ?? []) {
      if (!exerciseIds.has(alternativeId)) {
        add(
          'error',
          'unknown-alternative-ref',
          `Alternativa inexistente: ${alternativeId}`,
          ref,
        )
      }
      if (alternativeId === exercise.id) {
        add(
          'error',
          'alternative-self',
          'Un ejercicio no puede ser alternativa de sí mismo',
          ref,
        )
      }
    }
  }

  // Higiene del grafo de ejercicios: duplicados documentados, alias y ciclos.
  const exerciseById = new Map(
    manifest.exercises.map((exercise) => [exercise.id, exercise]),
  )
  const exerciseSlugs = new Set(
    manifest.exercises.map((exercise) => exercise.slug),
  )

  const normalizeName = (value: string): string =>
    value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()

  const byNameAndRegions = new Map<string, string[]>()
  for (const exercise of manifest.exercises) {
    const signature = `${normalizeName(exercise.name.es)}|${[...exercise.regions].sort().join(',')}`
    const list = byNameAndRegions.get(signature) ?? []
    list.push(exercise.id)
    byNameAndRegions.set(signature, list)
  }
  for (const ids of byNameAndRegions.values()) {
    if (ids.length < 2) continue
    const canonical = ids.filter((id) => !exerciseById.get(id)?.duplicateOf)
    if (canonical.length > 1) {
      add(
        'error',
        'duplicate-exercise',
        `Ejercicios duplicados sin marcar con duplicateOf: ${ids.join(', ')}`,
      )
    }
  }

  const relationGraph = new Map<string, string[]>()
  for (const exercise of manifest.exercises) {
    const ref = `exercise:${exercise.id}`
    if (exercise.duplicateOf) {
      if (exercise.duplicateOf === exercise.id) {
        add(
          'error',
          'duplicate-self',
          'duplicateOf no puede apuntar a sí mismo',
          ref,
        )
      } else if (!exerciseIds.has(exercise.duplicateOf)) {
        add(
          'error',
          'unknown-duplicate-ref',
          `duplicateOf inexistente: ${exercise.duplicateOf}`,
          ref,
        )
      }
    }
    for (const alias of exercise.aliases) {
      if (exerciseIds.has(alias) || exerciseSlugs.has(alias)) {
        add(
          'error',
          'alias-collision',
          `Alias que colisiona con un id/slug existente: ${alias}`,
          ref,
        )
      }
    }
    // Las progresiones forman un orden dirigido («B es más difícil que A»).
    // Regresiones y progresiones son inversas, así que basta con una para
    // detectar ciclos sin falsos positivos.
    relationGraph.set(exercise.id, [...exercise.progressions])
  }

  // Ciclos en el grafo de progresión/regresión.
  const WHITE = 0
  const GRAY = 1
  const BLACK = 2
  const colors = new Map<string, number>()
  const visit = (id: string): boolean => {
    colors.set(id, GRAY)
    for (const next of relationGraph.get(id) ?? []) {
      if (!relationGraph.has(next)) continue
      const color = colors.get(next) ?? WHITE
      if (color === GRAY) return true
      if (color === WHITE && visit(next)) return true
    }
    colors.set(id, BLACK)
    return false
  }
  for (const exercise of manifest.exercises) {
    if ((colors.get(exercise.id) ?? WHITE) === WHITE && visit(exercise.id)) {
      add(
        'error',
        'relation-cycle',
        'Ciclo en las relaciones de progresión/regresión',
        `exercise:${exercise.id}`,
      )
      break
    }
  }

  const routineIds = new Set<string>()

  for (const routine of manifest.routines) {
    const ref = `routine:${routine.id}`
    if (routineIds.has(routine.id)) {
      add('error', 'duplicate-id', `Id de rutina duplicado: ${routine.id}`, ref)
    }
    routineIds.add(routine.id)
    registerSlug('routine', routine.slug, ref)

    if (!routine.name.es.trim()) {
      add('error', 'missing-es-name', 'Falta el nombre en español', ref)
    }
    if (routine.items.length === 0) {
      add('error', 'empty-routine', 'La rutina no tiene elementos', ref)
    }
    if (
      routine.estimatedMinutes <= 0 ||
      routine.estimatedMinutes > MAX_ROUTINE_MINUTES
    ) {
      add(
        'error',
        'invalid-duration',
        `estimatedMinutes debe estar entre 1 y ${MAX_ROUTINE_MINUTES}`,
        ref,
      )
    }

    requireText(routine.summary, ref, 'summary')
    requireList(routine.safetyNotes, ref, 'safetyNotes')
    if (!routine.goal) {
      add('warning', 'missing-routine-goal', 'La rutina no declara goal', ref)
    }
    if (!routine.level) {
      add('warning', 'missing-routine-level', 'La rutina no declara level', ref)
    }

    let estimatedSeconds = 0
    for (const item of routine.items) {
      if (item.kind === 'exercise') {
        if (!exerciseIds.has(item.exerciseId)) {
          add(
            'error',
            'unknown-exercise-ref',
            `La rutina referencia un ejercicio inexistente: ${item.exerciseId}`,
            ref,
          )
        }
        validatePrescription(item.prescription, ref)
        estimatedSeconds += estimatePrescriptionSeconds(item.prescription)
      } else {
        if (!item.label.es.trim()) {
          add('error', 'missing-label', 'Elemento sin etiqueta', ref)
        }
        requireText(item.label, ref, 'label')
        if (!item.note) {
          add('error', 'missing-label-note', 'Bloque sin descripción', ref)
        } else {
          requireText(item.note, ref, 'labelNote')
        }
        if (item.prescription) {
          validatePrescription(item.prescription, ref)
          estimatedSeconds += estimatePrescriptionSeconds(item.prescription)
        }
      }
    }

    // La duración es una promesa: ni se queda corta ni se pasa.
    const estimatedMinutes = estimatedSeconds / 60
    const tolerance = Math.max(
      ROUTINE_DURATION_SLACK_MINUTES,
      routine.estimatedMinutes * ROUTINE_DURATION_SLACK,
    )
    if (Math.abs(estimatedMinutes - routine.estimatedMinutes) > tolerance) {
      add(
        'error',
        'routine-duration-mismatch',
        `La rutina declara ${routine.estimatedMinutes} min y sus dosis suman ${estimatedMinutes.toFixed(1)}`,
        ref,
      )
    }

    for (const id of routineExerciseIds(routine)) {
      const exercise = exerciseById.get(id)
      if (exercise?.duplicateOf) {
        add(
          'error',
          'routine-uses-duplicate',
          `Usa ${id}; el ejercicio canónico es ${exercise.duplicateOf}`,
          ref,
        )
      }
      for (const equipment of exercise?.equipment ?? []) {
        if (equipment === 'none' || routine.equipment.includes(equipment)) {
          continue
        }
        add(
          'error',
          'routine-equipment-missing',
          `${id} necesita ${equipment} y la rutina no lo declara`,
          ref,
        )
      }
    }
  }

  // Dos rutinas con casi los mismos ejercicios no dan variedad: sobra una.
  const visibleRoutines = manifest.routines.filter(
    (routine) => !routine.deprecated,
  )
  visibleRoutines.forEach((routine, index) => {
    for (const other of visibleRoutines.slice(index + 1)) {
      const overlap = routineOverlap(routine, other)
      if (overlap <= MAX_ROUTINE_OVERLAP) continue
      add(
        'error',
        'routine-overlap',
        `Comparte el ${Math.round(overlap * 100)} % de los ejercicios con ${other.id}`,
        `routine:${routine.id}`,
      )
    }
  })

  // Higiene del grafo de sustituciones de rutinas: una rutina puede quedar
  // deprecada, pero su `replacedBy` debe existir y no puede formar ciclos.
  const routinesById = new Map(
    manifest.routines.map((routine) => [routine.id, routine]),
  )
  for (const routine of manifest.routines) {
    const ref = `routine:${routine.id}`
    if (routine.deprecated && !routine.replacedBy) {
      add(
        'warning',
        'deprecated-without-replacement',
        'La rutina está deprecada pero no declara replacedBy',
        ref,
      )
    }
    if (!routine.replacedBy) continue
    if (routine.replacedBy === routine.id) {
      add(
        'error',
        'replaced-self',
        'replacedBy no puede apuntar a la propia rutina',
        ref,
      )
    } else if (!routinesById.has(routine.replacedBy)) {
      add(
        'error',
        'unknown-replaced-by',
        `replacedBy inexistente: ${routine.replacedBy}`,
        ref,
      )
    }
  }

  const replacementGraph = new Map(
    manifest.routines
      .filter((routine) => routine.replacedBy)
      .map((routine) => [routine.id, routine.replacedBy]),
  )
  const replacementColors = new Map<string, number>()
  const visitReplacement = (id: string): boolean => {
    const current = replacementGraph.get(id)
    if (!current) return false
    replacementColors.set(id, GRAY)
    const color = replacementColors.get(current) ?? WHITE
    if (color === GRAY) return true
    if (color === WHITE && visitReplacement(current)) return true
    replacementColors.set(id, BLACK)
    return false
  }
  for (const routine of manifest.routines) {
    if (
      (replacementColors.get(routine.id) ?? WHITE) === WHITE &&
      visitReplacement(routine.id)
    ) {
      add(
        'error',
        'replacement-cycle',
        'Ciclo en las sustituciones de rutinas',
        `routine:${routine.id}`,
      )
      break
    }
  }

  const assessmentIds = new Set<string>()

  for (const assessment of manifest.assessments) {
    const ref = `assessment:${assessment.id}`
    if (assessmentIds.has(assessment.id)) {
      add(
        'error',
        'duplicate-id',
        `Id de evaluación duplicado: ${assessment.id}`,
        ref,
      )
    }
    assessmentIds.add(assessment.id)
    registerSlug('assessment', assessment.slug, ref)

    if (!assessment.name.es.trim()) {
      add('error', 'missing-es-name', 'Falta el nombre en español', ref)
    }
    if (assessment.instructions.es.length === 0) {
      add('error', 'missing-instructions', 'Sin instrucciones en español', ref)
    }
    requireText(assessment.summary, ref, 'summary')
    requireList(assessment.instructions, ref, 'instructions')
  }

  // Programas de varias semanas: referencian rutinas y evaluaciones existentes.
  const programIds = new Set<string>()
  for (const program of manifest.programs) {
    const ref = `program:${program.id}`
    if (programIds.has(program.id)) {
      add(
        'error',
        'duplicate-id',
        `Id de programa duplicado: ${program.id}`,
        ref,
      )
    }
    programIds.add(program.id)
    if (!program.title.es.trim()) {
      add('error', 'missing-es-name', 'Falta el nombre en español', ref)
    }
    requireText(program.title, ref, 'title')
    requireText(program.summary, ref, 'summary')
    if (program.version < 1) {
      add('error', 'invalid-version', 'version debe ser >= 1', ref)
    }
    if (program.durationWeeks < 1) {
      add('error', 'invalid-weeks', 'durationWeeks debe ser >= 1', ref)
    }
    if (program.sessionsPerWeek < 1) {
      add('error', 'invalid-frequency', 'sessionsPerWeek debe ser >= 1', ref)
    }
    if (program.blocks.length === 0) {
      add('error', 'empty-program', 'El programa no tiene bloques', ref)
    }
    const blockWeeks = program.blocks.reduce(
      (total, block) => total + block.weeks,
      0,
    )
    if (blockWeeks !== program.durationWeeks) {
      add(
        'warning',
        'weeks-mismatch',
        `Los bloques suman ${blockWeeks} semanas y el programa declara ${program.durationWeeks}`,
        ref,
      )
    }
    if (
      program.deloadAfterWeeks !== undefined &&
      program.deloadAfterWeeks >= program.durationWeeks
    ) {
      add(
        'error',
        'unreachable-deload',
        'La semana de descarga queda fuera de la duración del programa',
        ref,
      )
    }
    for (const id of program.legacyRoutineIds ?? []) {
      if (!routineIds.has(id)) {
        add(
          'error',
          'unknown-routine-ref',
          `legacyRoutineIds apunta a una rutina inexistente: ${id}`,
          ref,
        )
      }
    }
    for (const block of program.blocks) {
      if (block.routineIds.length === 0) {
        add('error', 'empty-block', 'Bloque sin rutinas', ref)
      }
      for (const routineId of block.routineIds) {
        if (!routineIds.has(routineId)) {
          add(
            'error',
            'unknown-routine-ref',
            `El programa referencia una rutina inexistente: ${routineId}`,
            ref,
          )
        }
      }
    }
    for (const measure of program.outcomeMeasures) {
      if (!assessmentIds.has(measure)) {
        add(
          'error',
          'unknown-assessment-ref',
          `El programa referencia una evaluación inexistente: ${measure}`,
          ref,
        )
      }
    }
  }

  // Revisión editorial: lenguaje seguro (sin claims no respaldados).
  const allText: string[] = []
  for (const exercise of manifest.exercises) {
    allText.push(
      ...collectText(exercise.name),
      ...collectText(exercise.summary),
      ...collectList(exercise.instructions),
      ...collectList(exercise.cues),
      ...collectList(exercise.commonMistakes),
      ...collectList(exercise.stopSignals),
    )
  }
  for (const routine of manifest.routines) {
    allText.push(
      ...collectText(routine.name),
      ...collectText(routine.summary),
      ...collectList(routine.safetyNotes),
    )
    for (const item of routine.items) {
      if (item.kind === 'exercise') {
        if (item.note) allText.push(...collectText(item.note))
      } else {
        allText.push(...collectText(item.label))
      }
    }
  }
  for (const assessment of manifest.assessments) {
    allText.push(
      ...collectText(assessment.name),
      ...collectText(assessment.summary),
      ...collectList(assessment.instructions),
    )
  }
  for (const source of manifest.sources) {
    allText.push(...collectText(source.label))
  }
  for (const program of manifest.programs) {
    allText.push(...collectText(program.title), ...collectText(program.summary))
  }
  for (const text of allText) {
    const lower = text.toLowerCase()
    for (const phrase of BANNED_PHRASES) {
      if (lower.includes(phrase)) {
        add(
          'error',
          'banned-language',
          `Frase no permitida («${phrase}»): ${text}`,
        )
      }
    }
  }

  if (manifest.exercises.length < 15) {
    add(
      'error',
      'not-enough-exercises',
      `Se esperaban al menos 15 ejercicios, hay ${manifest.exercises.length}`,
    )
  }

  if (manifest.routines.length < 8) {
    add(
      'warning',
      'routine-count',
      `Se esperaban al menos 8 rutinas, hay ${manifest.routines.length}`,
    )
  }

  const sourceIds = new Set(manifest.sources.map((source) => source.id))
  for (const exercise of manifest.exercises) {
    for (const evidence of exercise.evidence) {
      if (evidence.sourceId && !sourceIds.has(evidence.sourceId)) {
        add(
          'error',
          'unknown-source',
          `Fuente inexistente: ${evidence.sourceId}`,
          `exercise:${exercise.id}`,
        )
      }
      if (
        (evidence.level === 'moderate' || evidence.level === 'high') &&
        !evidence.sourceId
      ) {
        add(
          'warning',
          'missing-evidence-source',
          'La evidencia moderada/alta no declara sourceId',
          `exercise:${exercise.id}`,
        )
      }
    }
  }

  return issues
}
