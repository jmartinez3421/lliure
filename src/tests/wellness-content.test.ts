import { describe, expect, it } from 'vitest'
import { findProtocol, wellnessProtocols } from '@/content/wellness'
import type { MeditationProtocol } from '@/content/wellness'
import { validateWellness } from '@/content/wellness/validate'

const codes = (change: object, slug = 'wolf-mind') =>
  validateWellness(
    wellnessProtocols.map((protocol) =>
      protocol.slug === slug
        ? ({ ...protocol, ...change } as MeditationProtocol)
        : protocol,
    ),
  ).map((issue) => issue.code)

describe('protocolos de Calma', () => {
  it('están los trece del plan y son válidos', () => {
    expect(validateWellness(wellnessProtocols)).toEqual([])
    const count = (kind: string) =>
      wellnessProtocols.filter((protocol) => protocol.kind === kind).length
    expect([count('breathing'), count('meditation'), count('timer')]).toEqual([
      5, 7, 1,
    ])
  })

  it('rechaza textos incompletos, promesas y duraciones imposibles', () => {
    expect(codes({ name: { es: 'Solo español', ca: '', en: '' } })).toContain(
      'wellness-text',
    )
    expect(
      codes({ about: { es: 'Esto es detox', ca: 'x', en: 'x' } }),
    ).toContain('banned-phrase')
    expect(codes({ minutes: [1] })).toContain('wellness-duration')
    expect(codes({ minutes: [10, 5] })).toContain('wellness-duration')
    expect(codes({ cues: {} })).toContain('wellness-text')
    expect(codes({ slug: 'box' })).toContain('duplicate-slug')
  })

  it('rechaza introducciones y cierres fuera de medida', () => {
    const { spec } = findProtocol('wolf-mind') as MeditationProtocol
    expect(codes({ spec: { ...spec, intro: [] } })).toContain('wellness-timing')
  })
})
