/**
 * Banderas de dolor/alarma estructuradas. La app es educativa: ante una bandera
 * de bloqueo no se prescribe rutina correctiva, se recomienda valoración.
 */
export type PainFlag =
  | 'acute-pain'
  | 'swelling'
  | 'deformity'
  | 'locking'
  | 'instability'
  | 'cannot-load'
  | 'numbness'
  | 'strength-loss'
  | 'radiating-pain'
  | 'dizziness'
  | 'headache-after-impact'
  | 'chest-pain'
  | 'dyspnea'
  | 'syncope'
  | 'night-pain'
  | 'worsening-pain'

/** Banderas que detienen el flujo y recomiendan valoración profesional. */
export const BLOCKING_PAIN_FLAGS: PainFlag[] = [
  'acute-pain',
  'swelling',
  'deformity',
  'locking',
  'instability',
  'cannot-load',
  'numbness',
  'strength-loss',
  'radiating-pain',
  'dizziness',
  'headache-after-impact',
  'chest-pain',
  'dyspnea',
  'syncope',
  'worsening-pain',
]

const ALL_FLAGS = new Set<string>(BLOCKING_PAIN_FLAGS.concat('night-pain'))

/** Normaliza etiquetas heredadas (texto libre de la V1) a banderas tipadas. */
export function toPainFlags(flags: readonly string[]): PainFlag[] {
  return flags
    .map((flag) => flag.trim())
    .filter((flag): flag is PainFlag => ALL_FLAGS.has(flag))
}

/** ¿Hay alguna bandera que obligue a detener el flujo? */
export function hasBlockingPainFlag(flags: readonly PainFlag[]): boolean {
  return flags.some((flag) => BLOCKING_PAIN_FLAGS.includes(flag))
}
