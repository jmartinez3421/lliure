import type { BreathPattern, FixedBreathingPreset } from './types'

/**
 * Límites conservadores. Evitan configuraciones absurdas (fases de 0 s en
 * inhalar/exhalar, retenciones eternas o ciclos interminables). Las retenciones
 * sí admiten 0 s para patrones 4-7-8-0 o 4-2-6-0.
 */
export const BREATH_LIMITS = {
  minPhaseSeconds: 1,
  maxPhaseSeconds: 60,
  maxCycleSeconds: 120,
  minCycles: 1,
  maxCycles: 120,
} as const

/** Defaults prudentes de la respiración personalizada (exhalación > inhalación). */
export const DEFAULT_CUSTOM_PATTERN: BreathPattern = {
  inhaleSeconds: 4,
  holdInSeconds: 2,
  exhaleSeconds: 6,
  holdOutSeconds: 0,
}

export const DEFAULT_CUSTOM_CYCLES = 10

/**
 * Los tres modos fijos. El copy usa lenguaje prudente ("útil para", "orientada
 * a", "puede ayudar") y nunca promete curar nada.
 */
export const FIXED_BREATHING_PRESETS: FixedBreathingPreset[] = [
  {
    id: 'box',
    pattern: {
      inhaleSeconds: 4,
      holdInSeconds: 4,
      exhaleSeconds: 4,
      holdOutSeconds: 4,
    },
    defaultCycles: 8,
    nameKey: 'breathing.presets.box.name',
    descriptionKey: 'breathing.presets.box.description',
    usesKey: 'breathing.presets.box.uses',
  },
  {
    id: '478',
    pattern: {
      inhaleSeconds: 4,
      holdInSeconds: 7,
      exhaleSeconds: 8,
      holdOutSeconds: 0,
    },
    defaultCycles: 6,
    nameKey: 'breathing.presets.478.name',
    descriptionKey: 'breathing.presets.478.description',
    usesKey: 'breathing.presets.478.uses',
  },
  {
    id: 'relax',
    pattern: {
      inhaleSeconds: 4,
      holdInSeconds: 2,
      exhaleSeconds: 6,
      holdOutSeconds: 0,
    },
    defaultCycles: 10,
    nameKey: 'breathing.presets.relax.name',
    descriptionKey: 'breathing.presets.relax.description',
    usesKey: 'breathing.presets.relax.uses',
  },
]

export function fixedBreathingPreset(
  id: FixedBreathingPreset['id'],
): FixedBreathingPreset {
  return (
    FIXED_BREATHING_PRESETS.find((preset) => preset.id === id) ??
    FIXED_BREATHING_PRESETS[0]!
  )
}

function clampSeconds(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, Math.round(value)))
}

export function clampBreathPattern(pattern: BreathPattern): BreathPattern {
  return {
    inhaleSeconds: clampSeconds(
      pattern.inhaleSeconds,
      BREATH_LIMITS.minPhaseSeconds,
      BREATH_LIMITS.maxPhaseSeconds,
    ),
    holdInSeconds: clampSeconds(
      pattern.holdInSeconds,
      0,
      BREATH_LIMITS.maxPhaseSeconds,
    ),
    exhaleSeconds: clampSeconds(
      pattern.exhaleSeconds,
      BREATH_LIMITS.minPhaseSeconds,
      BREATH_LIMITS.maxPhaseSeconds,
    ),
    holdOutSeconds: clampSeconds(
      pattern.holdOutSeconds,
      0,
      BREATH_LIMITS.maxPhaseSeconds,
    ),
  }
}

export function clampCycles(value: number): number {
  return clampSeconds(value, BREATH_LIMITS.minCycles, BREATH_LIMITS.maxCycles)
}

export function breathCycleSeconds(pattern: BreathPattern): number {
  return (
    pattern.inhaleSeconds +
    pattern.holdInSeconds +
    pattern.exhaleSeconds +
    pattern.holdOutSeconds
  )
}

/** Devuelve claves i18n de error (vacío = patrón válido). */
export function validateBreathPattern(pattern: BreathPattern): string[] {
  const errors: string[] = []
  if (
    pattern.inhaleSeconds < BREATH_LIMITS.minPhaseSeconds ||
    pattern.inhaleSeconds > BREATH_LIMITS.maxPhaseSeconds
  ) {
    errors.push('breathing.validation.inhaleRange')
  }
  if (
    pattern.exhaleSeconds < BREATH_LIMITS.minPhaseSeconds ||
    pattern.exhaleSeconds > BREATH_LIMITS.maxPhaseSeconds
  ) {
    errors.push('breathing.validation.exhaleRange')
  }
  if (
    pattern.holdInSeconds < 0 ||
    pattern.holdInSeconds > BREATH_LIMITS.maxPhaseSeconds ||
    pattern.holdOutSeconds < 0 ||
    pattern.holdOutSeconds > BREATH_LIMITS.maxPhaseSeconds
  ) {
    errors.push('breathing.validation.holdRange')
  }
  if (breathCycleSeconds(pattern) > BREATH_LIMITS.maxCycleSeconds) {
    errors.push('breathing.validation.cycleTooLong')
  }
  return errors
}

/** Devuelve claves i18n de error para el número de ciclos (vacío = válido). */
export function validateCycles(cycles: number): string[] {
  if (
    cycles < BREATH_LIMITS.minCycles ||
    cycles > BREATH_LIMITS.maxCycles ||
    !Number.isFinite(cycles)
  ) {
    return ['breathing.validation.cyclesRange']
  }
  return []
}

export function patternEquals(a: BreathPattern, b: BreathPattern): boolean {
  return (
    a.inhaleSeconds === b.inhaleSeconds &&
    a.holdInSeconds === b.holdInSeconds &&
    a.exhaleSeconds === b.exhaleSeconds &&
    a.holdOutSeconds === b.holdOutSeconds
  )
}

/** Etiqueta visible del patrón: "4-4-4-4", "4-7-8-0". */
export function patternLabel(pattern: BreathPattern): string {
  return [
    pattern.inhaleSeconds,
    pattern.holdInSeconds,
    pattern.exhaleSeconds,
    pattern.holdOutSeconds,
  ].join('-')
}
