import { describe, expect, it } from 'vitest'
import {
  buildCustomExercise,
  draftFromCustomExercise,
  isLocaleComplete,
  validateCustomExerciseDraft,
  type CustomExerciseDraft,
} from '@/domain/exercise/custom'
import { prescriptionWithMode } from '@/domain/exercise/prescription'

function minimalDraft(): CustomExerciseDraft {
  return {
    name: { es: 'Ejercicio de prueba' },
    summary: { es: 'Resumen de prueba' },
    instructions: { es: ['Paso uno'] },
    cues: { es: [] },
    commonMistakes: { es: [] },
    stopSignals: { es: ['Detente si notas dolor agudo.'] },
    regions: ['knee'],
    methods: ['static'],
    equipment: ['none'],
    goals: ['general-mobility'],
    defaultPrescription: {
      mode: 'duration',
      sets: 2,
      value: 30,
      unit: 'seconds',
      perSide: false,
      restSeconds: 15,
    },
    unilateral: false,
  }
}

describe('validateCustomExerciseDraft', () => {
  it('reports every missing required field', () => {
    expect(
      validateCustomExerciseDraft({
        ...minimalDraft(),
        name: { es: '  ' },
        summary: { es: '' },
        instructions: { es: [] },
        stopSignals: { es: [] },
        regions: [],
        methods: [],
      }),
    ).toEqual([
      'name',
      'summary',
      'instructions',
      'stopSignals',
      'regions',
      'methods',
    ])
  })

  it('rejects an invalid prescription', () => {
    expect(
      validateCustomExerciseDraft({
        ...minimalDraft(),
        defaultPrescription: { ...minimalDraft().defaultPrescription, sets: 0 },
      }),
    ).toContain('prescription')
  })

  it('accepts a complete Spanish draft', () => {
    expect(validateCustomExerciseDraft(minimalDraft())).toEqual([])
  })
})

describe('isLocaleComplete', () => {
  it('is true only for locales with name, summary and instructions', () => {
    const draft = minimalDraft()
    expect(isLocaleComplete(draft, 'es')).toBe(true)
    expect(isLocaleComplete(draft, 'ca')).toBe(false)
    expect(isLocaleComplete(draft, 'en')).toBe(false)
  })
})

describe('buildCustomExercise', () => {
  it('builds safe defaults and leaves missing locales undefined', () => {
    const exercise = buildCustomExercise(
      { ...minimalDraft(), name: { es: 'Mi ejercicio' } },
      { id: 'custom-1', createdAt: '2026-01-01', updatedAt: '2026-01-01' },
    )

    expect(exercise.slug).toBe('custom-1')
    expect(exercise.sports).toEqual(['general'])
    expect(exercise.timing).toEqual(['dedicated'])
    expect(exercise.evidence).toEqual([])
    expect(exercise.media).toEqual([])
    expect(exercise.name).toEqual({ es: 'Mi ejercicio' })
    expect(exercise.defaultPrescription.unit).toBe('seconds')
    expect(exercise.createdAt).toBe('2026-01-01')
    expect(exercise.updatedAt).toBe('2026-01-01')
  })

  it('drops empty optional locales so localization falls back to Spanish', () => {
    const exercise = buildCustomExercise(
      {
        ...minimalDraft(),
        name: { es: '  Nombre  ', ca: '   ', en: '' },
        summary: { es: 'Resumen', ca: '' },
        instructions: { es: [' Paso '], ca: [], en: ['  '] },
        cues: { es: [], ca: ['  '] },
        commonMistakes: { es: [] },
        stopSignals: { es: [' Detente '], ca: [] },
      },
      { id: 'custom-4', createdAt: '2026-01-01', updatedAt: '2026-01-01' },
    )

    expect(exercise.name).toEqual({ es: 'Nombre' })
    expect(exercise.summary).toEqual({ es: 'Resumen' })
    expect(exercise.instructions).toEqual({ es: ['Paso'] })
    expect(exercise.cues).toEqual({ es: [] })
    expect(exercise.stopSignals).toEqual({ es: ['Detente'] })
  })

  it('falls back to no equipment when none is chosen', () => {
    const exercise = buildCustomExercise(
      { ...minimalDraft(), equipment: [] },
      { id: 'custom-2', createdAt: '2026-01-01', updatedAt: '2026-01-01' },
    )
    expect(exercise.equipment).toEqual(['none'])
  })
})

describe('prescriptionWithMode', () => {
  it('derives the matching unit from the mode', () => {
    const prescription = prescriptionWithMode(
      minimalDraft().defaultPrescription,
      'distance',
    )
    expect(prescription.mode).toBe('distance')
    expect(prescription.unit).toBe('meters')
  })
})

describe('draftFromCustomExercise', () => {
  it('round-trips the editable fields', () => {
    const draft = minimalDraft()
    const exercise = buildCustomExercise(draft, {
      id: 'custom-3',
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    })

    expect(draftFromCustomExercise(exercise)).toEqual(draft)
  })
})
