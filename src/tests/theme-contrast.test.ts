import { describe, expect, it } from 'vitest'

/**
 * Verificación de contraste WCAG 2.1 (AA) de los tokens de color de Lliure.
 * Los valores replican `src/styles/lliure-theme.css`; si cambian allí, deben
 * actualizarse aquí. El objetivo es medir el contraste de forma determinista sin
 * depender de un navegador.
 */

function relativeLuminance(hex: string): number {
  const value = hex.replace('#', '')
  const channels = [0, 2, 4].map((index) => {
    const channel = parseInt(value.slice(index, index + 2), 16) / 255
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!
}

function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const hi = Math.max(la, lb)
  const lo = Math.min(la, lb)
  return (hi + 0.05) / (lo + 0.05)
}

type Palette = {
  name: string
  background: string
  surface: string
  foreground: string
  muted: string
  accent: string
  accentForeground: string
  brandSecondary: string
  danger: string
  warning: string
  success: string
}

const DARK: Palette = {
  name: 'dark',
  background: '#0b1416',
  surface: '#132125',
  foreground: '#f1f7f6',
  muted: '#a7bcbc',
  accent: '#65dec8',
  accentForeground: '#082721',
  brandSecondary: '#b9adfa',
  danger: '#ff979b',
  warning: '#f3c77b',
  success: '#91d6a3',
}

const LIGHT: Palette = {
  name: 'light',
  background: '#f4f8f8',
  surface: '#ffffff',
  foreground: '#0c1c1f',
  muted: '#465a5e',
  accent: '#0b6b5b',
  accentForeground: '#ffffff',
  brandSecondary: '#5346a8',
  danger: '#a9241d',
  warning: '#7a5200',
  success: '#1c6b38',
}

const AA = 4.5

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
})
