import { breathingProtocols } from './breathing'
import { meditationProtocols } from './meditations'
import type { TimerProtocol, WellnessProtocol } from './types'

export type {
  BreathingProtocol,
  MeditationProtocol,
  Text,
  TimerProtocol,
  WellnessProtocol,
} from './types'

export const timerProtocol: TimerProtocol = {
  kind: 'timer',
  slug: 'arctic-timer',
  name: {
    es: 'Temporizador Ártico',
    ca: 'Temporitzador Àrtic',
    en: 'Arctic Timer',
  },
  summary: {
    es: 'Silencio, a tu medida.',
    ca: 'Silenci, a la teva mida.',
    en: 'Silence, your way.',
  },
  about: {
    es: 'Sin guía ni texto: solo tú, una campana al empezar y otra al acabar. Si quieres, también cada pocos minutos.',
    ca: 'Sense guia ni text: només tu, una campana en començar i una altra en acabar. Si vols, també cada pocs minuts.',
    en: 'No guidance, no text: just you, a bell to start and one to finish. If you like, one every few minutes too.',
  },
  minutes: [5, 10, 15, 20, 30],
}

/** Límites del temporizador libre, en minutos. */
export const TIMER_LIMITS = { min: 1, max: 45 } as const
export const TIMER_INTERVALS = [2, 5, 10] as const

/**
 * Protocolos de Calma. Se importa solo desde sus pantallas: no debe entrar en
 * el arranque de la app.
 */
export const wellnessProtocols: readonly WellnessProtocol[] = [
  ...breathingProtocols,
  ...meditationProtocols,
  timerProtocol,
]

export function findProtocol(slug: string): WellnessProtocol | undefined {
  return wellnessProtocols.find((protocol) => protocol.slug === slug)
}
