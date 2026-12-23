import { describe, expect, it } from 'vitest'
import css from '@/styles/lliure-theme.css?raw'
import { AA, DARK, LIGHT, NON_TEXT, contrastRatio } from './theme-palette'

/** Tokens hex declarados en el bloque de un tema. */
function tokensOf(theme: 'dark' | 'light'): Record<string, string> {
  const block = css.split(`:root[data-theme='${theme}'] {`)[1]!.split('\n}')[0]!
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [
      m[1]!,
      m[2]!,
    ]),
  )
}

const kebab = (key: string) =>
  key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

const GAME_TOKENS = [
  'xp-amber',
  'streak-ember',
  'frost-crystal',
  'wellness-aurora',
]

describe.each([DARK, LIGHT])('tokens del tema $name', (palette) => {
  const tokens = tokensOf(palette.name)

  it('la paleta de las pruebas coincide con el CSS', () => {
    const { name: _name, ...colors } = palette
    for (const [key, value] of Object.entries(colors)) {
      expect(tokens[kebab(key)], key).toBe(value)
    }
  })

  it.each(GAME_TOKENS)('%s cumple AA como texto en cada superficie', (name) => {
    for (const surface of ['background', 'surface', 'surface-secondary']) {
      expect(
        contrastRatio(tokens[name]!, tokens[surface]!),
        surface,
      ).toBeGreaterThanOrEqual(AA)
    }
  })

  it.each(GAME_TOKENS)('%s se distingue del carril de progreso', (name) => {
    expect(
      contrastRatio(tokens[name]!, tokens['surface-tertiary']!),
    ).toBeGreaterThanOrEqual(NON_TEXT)
  })

  it.each(GAME_TOKENS)('%s se expone como utilidad de Tailwind', (name) => {
    expect(css).toContain(`--color-${name}: var(--${name});`)
  })
})
