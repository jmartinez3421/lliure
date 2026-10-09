import type { Prescription } from '../domain/exercise/types'
import {
  estimatePrescriptionSeconds,
  prescriptionMatchesMode,
} from '../domain/exercise/prescription'
import type { ContentManifest } from './content-manifest'

export type ContentIssueLevel = 'error' | 'warning'

export type ContentIssue = {
  level: ContentIssueLevel
  code: string
  message: string
  ref?: string
}

const MAX_ROUTINE_MINUTES = 60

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
    validatePrescription(exercise.defaultPrescription, ref)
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
        if (item.prescription) {
          validatePrescription(item.prescription, ref)
          estimatedSeconds += estimatePrescriptionSeconds(item.prescription)
        }
      }
    }

    const estimatedMinutes = estimatedSeconds / 60
    if (estimatedMinutes > routine.estimatedMinutes * 1.5 + 2) {
      add(
        'warning',
        'duration-overflow',
        `La duración estimada (${estimatedMinutes.toFixed(1)} min) supera la declarada (${routine.estimatedMinutes} min)`,
        ref,
      )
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
  }

  if (manifest.exercises.length < 15) {
    add(
      'error',
      'not-enough-exercises',
      `Se esperaban al menos 15 ejercicios, hay ${manifest.exercises.length}`,
    )
  }

  if (manifest.routines.length !== 8) {
    add(
      'warning',
      'routine-count',
      `Se esperaban 8 rutinas, hay ${manifest.routines.length}`,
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
    }
  }

  return issues
}
