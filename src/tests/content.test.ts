import { describe, expect, it } from 'vitest'
import { contentManifest } from '@/content/content-manifest'
import { validateContent } from '@/content/validation'
import type { Exercise } from '@/domain/exercise/types'

function first<T>(items: T[]): T {
  const value = items[0]
  if (!value) throw new Error('Expected at least one item')
  return value
}

describe('content manifest', () => {
  it('has no validation errors', () => {
    const errors = validateContent(contentManifest).filter(
      (issue) => issue.level === 'error',
    )
    expect(errors).toEqual([])
  })

  it('has no validation warnings', () => {
    const warnings = validateContent(contentManifest).filter(
      (issue) => issue.level === 'warning',
    )
    expect(warnings).toEqual([])
  })

  it('ships the expected exercise and routine counts', () => {
    expect(contentManifest.exercises).toHaveLength(118)
    expect(contentManifest.routines).toHaveLength(45)
  })

  it('flags a routine that references a missing exercise', () => {
    const faulty = {
      ...contentManifest,
      routines: [
        {
          ...first(contentManifest.routines),
          items: [
            {
              kind: 'exercise' as const,
              exerciseId: 'does-not-exist',
              prescription: {
                mode: 'reps' as const,
                sets: 1,
                value: 5,
                unit: 'reps' as const,
                perSide: false,
              },
            },
          ],
        },
      ],
    }

    const codes = validateContent(faulty).map((issue) => issue.code)
    expect(codes).toContain('unknown-exercise-ref')
  })

  it('flags a prescription whose mode and unit do not match', () => {
    const faulty = {
      ...contentManifest,
      exercises: [
        {
          ...first(contentManifest.exercises),
          defaultPrescription: {
            mode: 'duration' as const,
            sets: 1,
            value: 10,
            unit: 'reps' as const,
            perSide: false,
          },
        },
        ...contentManifest.exercises.slice(1),
      ],
    }

    const codes = validateContent(faulty).map((issue) => issue.code)
    expect(codes).toContain('prescription-mode-mismatch')
  })

  it('has no banned editorial language', () => {
    const codes = validateContent(contentManifest).map((issue) => issue.code)
    expect(codes).not.toContain('banned-language')
  })

  it('flags banned editorial language', () => {
    const faulty = {
      ...contentManifest,
      exercises: [
        {
          ...first(contentManifest.exercises),
          summary: { es: 'Ayuda a desbloquear la cadera.' },
        },
        ...contentManifest.exercises.slice(1),
      ],
    }
    expect(validateContent(faulty).map((issue) => issue.code)).toContain(
      'banned-language',
    )
  })

  it('flags undocumented duplicate exercises', () => {
    const a = first(contentManifest.exercises)
    const b = contentManifest.exercises[1]
    if (!b) throw new Error('Expected two exercises')
    const dupA: Exercise = {
      ...a,
      name: { es: 'Movimiento X' },
      regions: ['knee'],
      duplicateOf: undefined,
    }
    const dupB: Exercise = {
      ...b,
      name: { es: 'Movimiento X' },
      regions: ['knee'],
      duplicateOf: undefined,
    }
    const faulty = {
      ...contentManifest,
      exercises: [dupA, dupB, ...contentManifest.exercises.slice(2)],
    }
    expect(validateContent(faulty).map((issue) => issue.code)).toContain(
      'duplicate-exercise',
    )
  })

  it('flags a duplicateOf that does not resolve', () => {
    const faulty = {
      ...contentManifest,
      exercises: [
        { ...first(contentManifest.exercises), duplicateOf: 'does-not-exist' },
        ...contentManifest.exercises.slice(1),
      ],
    }
    expect(validateContent(faulty).map((issue) => issue.code)).toContain(
      'unknown-duplicate-ref',
    )
  })

  it('flags a cycle in the progression graph', () => {
    const a = first(contentManifest.exercises)
    const b = contentManifest.exercises[1]
    if (!b) throw new Error('Expected two exercises')
    const faulty = {
      ...contentManifest,
      exercises: [
        { ...a, progressions: [b.id] },
        { ...b, progressions: [a.id] },
        ...contentManifest.exercises.slice(2),
      ],
    }
    expect(validateContent(faulty).map((issue) => issue.code)).toContain(
      'relation-cycle',
    )
  })

  it('flags an alias that collides with an existing id', () => {
    const a = first(contentManifest.exercises)
    const b = contentManifest.exercises[1]
    if (!b) throw new Error('Expected two exercises')
    const faulty = {
      ...contentManifest,
      exercises: [
        { ...a, aliases: [b.id] },
        ...contentManifest.exercises.slice(1),
      ],
    }
    expect(validateContent(faulty).map((issue) => issue.code)).toContain(
      'alias-collision',
    )
  })

  it('flags a routine replacedBy that does not resolve', () => {
    const faulty = {
      ...contentManifest,
      routines: [
        {
          ...first(contentManifest.routines),
          deprecated: true,
          replacedBy: 'does-not-exist',
        },
        ...contentManifest.routines.slice(1),
      ],
    }
    expect(validateContent(faulty).map((issue) => issue.code)).toContain(
      'unknown-replaced-by',
    )
  })

  it('flags a replacement cycle between routines', () => {
    const a = first(contentManifest.routines)
    const b = contentManifest.routines[1]
    if (!b) throw new Error('Expected two routines')
    const faulty = {
      ...contentManifest,
      routines: [
        { ...a, deprecated: true, replacedBy: b.id },
        { ...b, deprecated: true, replacedBy: a.id },
        ...contentManifest.routines.slice(2),
      ],
    }
    expect(validateContent(faulty).map((issue) => issue.code)).toContain(
      'replacement-cycle',
    )
  })

  it('warns when a moderate exercise has no source', () => {
    const faulty = {
      ...contentManifest,
      exercises: [
        {
          ...first(contentManifest.exercises),
          evidence: [{ level: 'moderate' as const }],
        },
        ...contentManifest.exercises.slice(1),
      ],
    }
    expect(validateContent(faulty).map((issue) => issue.code)).toContain(
      'missing-evidence-source',
    )
  })

  it('warns when a routine omits goal or level', () => {
    const routine = first(contentManifest.routines)
    const faulty = {
      ...contentManifest,
      routines: [
        { ...routine, goal: undefined, level: undefined },
        ...contentManifest.routines.slice(1),
      ],
    }
    const codes = validateContent(faulty).map((issue) => issue.code)
    expect(codes).toContain('missing-routine-goal')
    expect(codes).toContain('missing-routine-level')
  })

  it('flags an unknown evidence source', () => {
    const faulty = {
      ...contentManifest,
      exercises: [
        {
          ...first(contentManifest.exercises),
          evidence: [{ level: 'moderate' as const, sourceId: 'S404' }],
        },
        ...contentManifest.exercises.slice(1),
      ],
    }
    expect(validateContent(faulty).map((issue) => issue.code)).toContain(
      'unknown-source',
    )
  })

  it('flags a routine that replaces itself', () => {
    const routine = first(contentManifest.routines)
    const faulty = {
      ...contentManifest,
      routines: [
        { ...routine, deprecated: true, replacedBy: routine.id },
        ...contentManifest.routines.slice(1),
      ],
    }
    expect(validateContent(faulty).map((issue) => issue.code)).toContain(
      'replaced-self',
    )
  })

  it('flags an alternative that does not resolve or points to itself', () => {
    const exercise = first(contentManifest.exercises)
    const faulty = {
      ...contentManifest,
      exercises: [
        {
          ...exercise,
          alternatives: ['does-not-exist', exercise.id],
        },
        ...contentManifest.exercises.slice(1),
      ],
    }
    const codes = validateContent(faulty).map((issue) => issue.code)
    expect(codes).toContain('unknown-alternative-ref')
    expect(codes).toContain('alternative-self')
  })
})
