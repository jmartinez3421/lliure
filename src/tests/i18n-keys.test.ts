import { describe, expect, it } from 'vitest'
import { en } from '@/app/i18n/locales/en'

function flatten(value: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key
    if (child && typeof child === 'object') {
      return flatten(child as Record<string, unknown>, path)
    }
    return [path]
  })
}

/** Claves i18n estáticas (sin interpolación) referenciadas en `src`. */
const STATIC_KEY = /\bt\(\s*(['"`])([^'"`$]*?)\1/g

const sources = import.meta.glob('../**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

describe('i18n key coverage', () => {
  it('every static t() key used in src exists in the locale', () => {
    const known = new Set(flatten(en))
    const missing = new Map<string, string>()

    for (const [file, source] of Object.entries(sources)) {
      let match: RegExpExecArray | null
      const pattern = new RegExp(STATIC_KEY.source, STATIC_KEY.flags)
      while ((match = pattern.exec(source)) !== null) {
        const key = match[2]
        if (!key || known.has(key)) continue
        missing.set(key, file)
      }
    }

    expect([...missing.entries()]).toEqual([])
  })

  it('every i18n key returned by the domain exists in the locale', () => {
    const known = new Set(flatten(en))
    const roots = Object.keys(en).join('|')
    const literal = new RegExp(`'((?:${roots})(?:\\.[\\w-]+){1,})'`, 'g')
    const missing = new Map<string, string>()

    for (const [file, source] of Object.entries(sources)) {
      if (!file.includes('/domain/')) continue
      for (const [, key] of source.matchAll(literal)) {
        if (key && !known.has(key)) missing.set(key, file)
      }
    }

    expect([...missing.entries()]).toEqual([])
  })
})
