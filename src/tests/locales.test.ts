import { describe, expect, it } from 'vitest'
import { ca } from '@/app/i18n/locales/ca'
import { en } from '@/app/i18n/locales/en'
import { es } from '@/app/i18n/locales/es'

function flatten(value: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key
    if (child && typeof child === 'object') {
      return flatten(child as Record<string, unknown>, path)
    }
    return [path]
  })
}

describe('i18n locales', () => {
  const baseline = flatten(en).sort()

  it('exposes a non-empty key set', () => {
    expect(baseline.length).toBeGreaterThan(0)
  })

  for (const [name, locale] of [
    ['es', es],
    ['ca', ca],
  ] as const) {
    it(`locale "${name}" has exactly the English key set`, () => {
      expect(flatten(locale).sort()).toEqual(baseline)
    })
  }
})
