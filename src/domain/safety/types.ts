export type ReadinessStatus = 'green' | 'amber' | 'red'

export type RedFlagId =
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

export const RED_FLAGS: RedFlagId[] = [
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
]

export type SafetyPolicy = {
  version: string
  /** Dolor: verde si <= greenMax, ámbar si <= amberMax, rojo por encima. */
  pain: { greenMax: number; amberMax: number }
  /** Fatiga percibida (0-10) con los mismos cortes. */
  fatigue: { greenMax: number; amberMax: number }
  /** Reducción de volumen en ámbar, como fracción (0-1). */
  amberVolumeReduction: [number, number]
}

/**
 * Política de autoregulación versionada. Centraliza los umbrales de la guía
 * para que ninguna capa los duplique.
 */
export const DEFAULT_SAFETY_POLICY: SafetyPolicy = {
  version: '1.1.0',
  pain: { greenMax: 2, amberMax: 4 },
  // Fatiga más sensible: a partir del nivel 4 (score 6) la sesión se modera.
  fatigue: { greenMax: 4, amberMax: 8 },
  amberVolumeReduction: [0.3, 0.5],
}
