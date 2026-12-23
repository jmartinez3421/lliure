import type { RoutineKind } from '@/domain/routine/types'
import type { BodyRegion, Goal } from '@/domain/shared/taxonomy'

/**
 * Tonos de los bloques de color (ADR 0050). Cada destino y cada tipo de
 * contenido tiene el suyo, siempre acompañado de texto e icono.
 */
export type Tone = 'mint' | 'aurora' | 'glacier' | 'ember' | 'amber' | 'berry'

export const toneClass = (tone: Tone) => `tone-${tone}`

const ROUTINE_TONE: Record<RoutineKind, Tone> = {
  morning: 'amber',
  night: 'aurora',
  'pre-workout': 'ember',
  'pre-crossfit': 'ember',
  'pre-combat': 'berry',
  'post-workout': 'glacier',
  focus: 'mint',
  recovery: 'glacier',
  mobility: 'mint',
  universal: 'amber',
}

/** Las rutinas de zona toman el color de la suya; el resto, el del tipo. */
export function routineTone(kind: RoutineKind, region?: BodyRegion): Tone {
  return kind === 'focus' && region ? REGION_TONE[region] : ROUTINE_TONE[kind]
}

export const REGION_TONE: Record<BodyRegion, Tone> = {
  neck: 'berry',
  'shoulder-scapula': 'aurora',
  'thoracic-spine': 'glacier',
  'wrist-elbow': 'amber',
  'hip-adductors': 'mint',
  knee: 'ember',
  'ankle-foot': 'glacier',
  'full-body': 'mint',
}

const GOAL_TONE: Partial<Record<Goal, Tone>> = {
  'ankle-dorsiflexion': 'glacier',
  'shoulder-flexion': 'aurora',
  'shoulder-external-rotation': 'berry',
  'thoracic-extension': 'glacier',
  'hip-rotation': 'mint',
  'knee-control': 'ember',
  'general-mobility': 'amber',
  recovery: 'aurora',
}

export const goalTone = (goal: Goal): Tone => GOAL_TONE[goal] ?? 'mint'

const WELLNESS_TONE: Record<string, Tone> = {
  'physiological-sigh': 'glacier',
  coherence: 'aurora',
  box: 'mint',
  downshift: 'berry',
  'four-seven-eight': 'aurora',
  'trench-reset': 'ember',
  'body-scan': 'aurora',
  'tense-release': 'berry',
  'wolf-mind': 'glacier',
  'tundra-clouds': 'aurora',
  'deep-rest': 'mint',
  'pre-action': 'ember',
  'arctic-timer': 'glacier',
}

/** Calma es violeta salvo que una práctica tenga su propio color. */
export const wellnessTone = (slug: string): Tone =>
  WELLNESS_TONE[slug] ?? 'aurora'
