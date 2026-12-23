/**
 * Verificación de contraste WCAG 2.1 (AA) de los tokens de color de Lliure.
 * Los valores replican `src/styles/lliure-theme.css`; si cambian allí, deben
 * actualizarse aquí (`theme-parity.test.ts` lo comprueba). El objetivo es medir el contraste de forma determinista sin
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

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const hi = Math.max(la, lb)
  const lo = Math.min(la, lb)
  return (hi + 0.05) / (lo + 0.05)
}

export type Palette = {
  name: 'dark' | 'light'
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
  border: string
  fieldBorder: string
}

export const DARK: Palette = {
  name: 'dark',
  background: '#0d171a',
  surface: '#17242a',
  foreground: '#eef4f3',
  muted: '#a3b5b6',
  accent: '#5fe0c8',
  accentForeground: '#06211c',
  brandSecondary: '#b9adfa',
  danger: '#ff9a9d',
  warning: '#f3c77b',
  success: '#8fd6a2',
  border: '#2a3d44',
  fieldBorder: '#6d8388',
}

export const LIGHT: Palette = {
  name: 'light',
  background: '#f3f7f6',
  surface: '#ffffff',
  foreground: '#10191a',
  muted: '#566466',
  accent: '#08705d',
  accentForeground: '#ffffff',
  brandSecondary: '#5b4fb0',
  danger: '#a3241d',
  warning: '#7a5200',
  success: '#1b6b3a',
  border: '#dbe4e1',
  fieldBorder: '#74817f',
}

export const AA = 4.5
export const NON_TEXT = 3
