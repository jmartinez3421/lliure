import type { WolfExpression } from '@/domain/mascot/types'

export type EyeShape = 'open' | 'half' | 'closed' | 'squint-in' | 'squint-out'

export type Face = {
  /** Ojo derecho e izquierdo de Floki (en pantalla, izquierda y derecha). */
  eyes: readonly [EyeShape, EyeShape]
  /** Cejas de frente; de perfil se usa la segunda. */
  brows?: readonly [string, string]
  mouth: 'smirk' | 'flat' | 'soft' | 'teeth'
}

/** Las caras que salen en ejercicios; las demás solo existen en 3D. */
export const FACES = {
  'smirk-rebel': {
    eyes: ['half', 'half'],
    brows: ['M-9 -11L8 -8', 'M-8 -11Q1 -19 9 -14'],
    mouth: 'smirk',
  },
  focused: {
    eyes: ['open', 'open'],
    brows: ['M-9 -13L8 -8', 'M-8 -8L9 -13'],
    mouth: 'flat',
  },
  'zen-closed': { eyes: ['closed', 'closed'], mouth: 'soft' },
  effort: {
    eyes: ['squint-in', 'squint-out'],
    brows: ['M-9 -14L8 -9', 'M-8 -9L9 -14'],
    mouth: 'teeth',
  },
} satisfies Partial<Record<WolfExpression, Face>>
