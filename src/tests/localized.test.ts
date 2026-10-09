import { describe, expect, it } from 'vitest'
import { localize, localizeList } from '@/domain/shared/localized'

describe('localized text', () => {
  it('returns the requested locale when present', () => {
    expect(localize({ es: 'hola', ca: 'hola', en: 'hello' }, 'en')).toBe(
      'hello',
    )
  })

  it('falls back to Spanish when a locale is missing', () => {
    expect(localize({ es: 'hola' }, 'ca')).toBe('hola')
    expect(localizeList({ es: ['a', 'b'] }, 'en')).toEqual(['a', 'b'])
  })
})
