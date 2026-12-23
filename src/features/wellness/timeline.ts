import {
  buildBreathingTimeline,
  buildMeditationTimeline,
  buildTimerTimeline,
  type WellnessTimeline,
} from '@/domain/wellness/timeline'
import { patternCycle } from '@/domain/wellness/breath'
import type { WellnessConfig } from '@/domain/wellness/types'
import { findProtocol } from '@/content/wellness'

/** Slug de la respiración con ritmo propio: no está en el catálogo. */
export const CUSTOM_SLUG = 'custom'

/** Línea temporal de una práctica; `undefined` si el protocolo ya no existe. */
export function timelineFor(
  config: WellnessConfig,
): WellnessTimeline | undefined {
  if (config.custom) {
    return buildBreathingTimeline(
      patternCycle(config.custom.pattern),
      config.seconds,
    )
  }
  const protocol = findProtocol(config.slug)
  if (!protocol) return undefined
  switch (protocol.kind) {
    case 'breathing': {
      const pace =
        protocol.paces.find((item) => item.id === config.pace) ??
        protocol.paces[0]!
      return buildBreathingTimeline(pace.cycle, config.seconds)
    }
    case 'meditation':
      return buildMeditationTimeline(protocol.spec, config.seconds)
    case 'timer':
      return buildTimerTimeline(config.seconds, config.intervalMinutes)
  }
}
