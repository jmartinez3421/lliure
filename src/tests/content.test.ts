import { describe, expect, it } from 'vitest'
import { contentManifest } from '@/content/content-manifest'
import { validateContent } from '@/content/validation'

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

  it('ships the expected exercise and routine counts', () => {
    expect(contentManifest.exercises).toHaveLength(40)
    expect(contentManifest.routines).toHaveLength(13)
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
})
