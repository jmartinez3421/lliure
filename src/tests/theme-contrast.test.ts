import { describe, expect, it } from 'vitest'
import { AA, DARK, LIGHT, NON_TEXT, contrastRatio } from './theme-palette'

describe.each([DARK, LIGHT])('theme contrast ($name)', (palette) => {
  it('body text on background and surface meets AA', () => {
    expect(
      contrastRatio(palette.foreground, palette.background),
    ).toBeGreaterThanOrEqual(AA)
    expect(
      contrastRatio(palette.foreground, palette.surface),
    ).toBeGreaterThanOrEqual(AA)
  })

  it('muted text meets AA', () => {
    expect(
      contrastRatio(palette.muted, palette.background),
    ).toBeGreaterThanOrEqual(AA)
    expect(
      contrastRatio(palette.muted, palette.surface),
    ).toBeGreaterThanOrEqual(AA)
  })

  it('accent, brand and semantic text meet AA', () => {
    for (const color of [
      palette.accent,
      palette.brandSecondary,
      palette.danger,
      palette.warning,
      palette.success,
    ]) {
      expect(contrastRatio(color, palette.background)).toBeGreaterThanOrEqual(
        AA,
      )
    }
  })

  it('text on the accent fill meets AA', () => {
    expect(
      contrastRatio(palette.accentForeground, palette.accent),
    ).toBeGreaterThanOrEqual(AA)
  })

  it('the control border is visible enough (3:1)', () => {
    expect(
      contrastRatio(palette.fieldBorder, palette.background),
    ).toBeGreaterThanOrEqual(NON_TEXT)
    expect(
      contrastRatio(palette.fieldBorder, palette.surface),
    ).toBeGreaterThanOrEqual(NON_TEXT)
  })
})
