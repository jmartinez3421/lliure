import type { LocalizedText } from '../shared/localized'

/** Papel en una sesión de movilidad: entrar, ganar rango, usarlo o respirar. */
export type MobilityRole = 'open' | 'stretch' | 'active' | 'breathe'

/** Lo que se estira, más fino que una región: la dosis se cuenta por aquí. */
export type MobilityTarget =
  | 'hip-flexors'
  | 'glutes'
  | 'adductors'
  | 'hamstrings'
  | 'quads'
  | 'calves'
  | 'feet'
  | 'chest'
  | 'lats'
  | 'shoulders'
  | 'upper-back'
  | 'waist'
  | 'lower-back'
  | 'neck'
  | 'wrists'

/** De arriba abajo: la sesión baja al suelo una vez y no vuelve a subir. */
export const POSTURES = ['standing', 'kneeling', 'seated', 'lying'] as const
export type Posture = (typeof POSTURES)[number]

/** Lo que hace que un ejercicio pueda entrar en las sesiones diarias. */
export type MobilityTag = {
  role: MobilityRole
  /** El primero es el principal. */
  targets: MobilityTarget[]
  posture: Posture
  /** Cómo hacerlo en contracción-relajación (PNF), si se presta. */
  contractRelax?: LocalizedText
}
