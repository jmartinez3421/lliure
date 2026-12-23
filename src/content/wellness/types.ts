import type { MeditationSpec } from '../../domain/wellness/timeline'
import type { BreathStep } from '../../domain/wellness/types'

/** El contenido de Calma existe siempre en los tres idiomas. */
export type Text = {
  readonly es: string
  readonly ca: string
  readonly en: string
}

type ProtocolBase = {
  readonly slug: string
  readonly name: Text
  /** Una línea para la lista. */
  readonly summary: Text
  /** Cómo se hace y para qué sirve, sin promesas. */
  readonly about: Text
  /** Duraciones que se ofrecen, en minutos. */
  readonly minutes: readonly number[]
}

export type BreathingProtocol = ProtocolBase & {
  readonly kind: 'breathing'
  /** Ritmos disponibles; el primero es el habitual. */
  readonly paces: readonly {
    readonly id: 'normal' | 'soft' | 'advanced'
    readonly cycle: readonly BreathStep[]
  }[]
}

export type MeditationProtocol = ProtocolBase & {
  readonly kind: 'meditation'
  /** Postura de Floki. */
  readonly posture: 'lotus' | 'supine'
  readonly spec: MeditationSpec
  readonly cues: Readonly<Record<string, Text>>
}

export type TimerProtocol = ProtocolBase & { readonly kind: 'timer' }

export type WellnessProtocol =
  BreathingProtocol | MeditationProtocol | TimerProtocol
