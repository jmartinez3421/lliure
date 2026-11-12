import type { Exercise, Prescription } from './types'
import { prescriptionMatchesMode } from './prescription'
import type { LocalizedList, LocalizedText } from '../shared/localized'
import type { SupportedLocale } from '../shared/locales'
import type { BodyRegion, Equipment, Goal, Method } from '../shared/taxonomy'

/** Ejercicio creado por el usuario. Reutiliza el modelo del catálogo. */
export type CustomExercise = Exercise & {
  createdAt: string
  updatedAt: string
}

/** Campos editables desde el formulario de ejercicios propios. */
export type CustomExerciseDraft = {
  name: LocalizedText
  summary: LocalizedText
  instructions: LocalizedList
  cues: LocalizedList
  commonMistakes: LocalizedList
  stopSignals: LocalizedList
  regions: BodyRegion[]
  methods: Method[]
  equipment: Equipment[]
  goals: Goal[]
  defaultPrescription: Prescription
  impact?: Exercise['impact']
  complexity?: Exercise['complexity']
  unilateral: boolean
}

export type CustomExerciseIssue =
  | 'name'
  | 'summary'
  | 'instructions'
  | 'stopSignals'
  | 'regions'
  | 'methods'
  | 'prescription'

function hasText(value: string | undefined): boolean {
  return (value ?? '').trim().length > 0
}

function hasItems(value: string[] | undefined): boolean {
  return (value ?? []).some((item) => item.trim().length > 0)
}

function cleanText(text: LocalizedText): LocalizedText {
  const clean: LocalizedText = { es: text.es.trim() }
  for (const locale of ['ca', 'en'] as const) {
    const value = text[locale]?.trim()
    if (value) clean[locale] = value
  }
  return clean
}

function cleanList(list: LocalizedList): LocalizedList {
  const normalize = (items: string[] | undefined): string[] =>
    (items ?? []).map((item) => item.trim()).filter((item) => item.length > 0)

  const clean: LocalizedList = { es: normalize(list.es) }
  for (const locale of ['ca', 'en'] as const) {
    const items = normalize(list[locale])
    if (items.length > 0) clean[locale] = items
  }
  return clean
}

/**
 * Comprueba los campos mínimos. Solo se exige español: catalán e inglés son
 * opcionales y la UI cae a `es` cuando faltan.
 */
export function validateCustomExerciseDraft(
  draft: CustomExerciseDraft,
): CustomExerciseIssue[] {
  const issues: CustomExerciseIssue[] = []
  if (!hasText(draft.name.es)) issues.push('name')
  if (!hasText(draft.summary.es)) issues.push('summary')
  if (!hasItems(draft.instructions.es)) issues.push('instructions')
  if (!hasItems(draft.stopSignals.es)) issues.push('stopSignals')
  if (draft.regions.length === 0) issues.push('regions')
  if (draft.methods.length === 0) issues.push('methods')
  if (
    draft.defaultPrescription.sets < 1 ||
    draft.defaultPrescription.value < 1 ||
    !prescriptionMatchesMode(draft.defaultPrescription)
  ) {
    issues.push('prescription')
  }
  return issues
}

/** Indica si una locale tiene el contenido mínimo para darse por traducida. */
export function isLocaleComplete(
  draft: CustomExerciseDraft,
  locale: SupportedLocale,
): boolean {
  return (
    hasText(draft.name[locale]) &&
    hasText(draft.summary[locale]) &&
    hasItems(draft.instructions[locale])
  )
}

/**
 * Construye un ejercicio propio con defaults seguros. Los campos que solo usa
 * el recomendador o el contenido validado quedan vacíos o con valores neutros.
 */
export function buildCustomExercise(
  draft: CustomExerciseDraft,
  options: { id: string; createdAt: string; updatedAt: string },
): CustomExercise {
  return {
    id: options.id,
    slug: options.id,
    version: 1,
    name: cleanText(draft.name),
    aliases: [],
    summary: cleanText(draft.summary),
    regions: [...draft.regions],
    movements: [],
    methods: [...draft.methods],
    goals: [...draft.goals],
    sports: ['general'],
    timing: ['dedicated'],
    equipment: draft.equipment.length > 0 ? [...draft.equipment] : ['none'],
    unilateral: draft.unilateral,
    impact: draft.impact,
    complexity: draft.complexity,
    instructions: cleanList(draft.instructions),
    cues: cleanList(draft.cues),
    commonMistakes: cleanList(draft.commonMistakes),
    regressions: [],
    progressions: [],
    alternatives: [],
    stopSignals: cleanList(draft.stopSignals),
    contraindicationTags: [],
    defaultPrescription: { ...draft.defaultPrescription },
    evidence: [],
    media: [],
    createdAt: options.createdAt,
    updatedAt: options.updatedAt,
  }
}

/** Extrae los campos editables de un ejercicio propio para precargar el formulario. */
export function draftFromCustomExercise(
  exercise: CustomExercise,
): CustomExerciseDraft {
  return {
    name: { ...exercise.name },
    summary: { ...exercise.summary },
    instructions: { ...exercise.instructions },
    cues: { ...exercise.cues },
    commonMistakes: { ...exercise.commonMistakes },
    stopSignals: { ...exercise.stopSignals },
    regions: [...exercise.regions],
    methods: [...exercise.methods],
    equipment: [...exercise.equipment],
    goals: [...exercise.goals],
    defaultPrescription: { ...exercise.defaultPrescription },
    impact: exercise.impact,
    complexity: exercise.complexity,
    unilateral: exercise.unilateral ?? false,
  }
}
