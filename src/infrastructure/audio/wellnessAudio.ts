import type { WellnessPhase } from '@/domain/wellness/types'

/** Armónicos de un cuenco: [múltiplo, volumen, segundos de cola]. */
const BOWL = [
  [1, 0.5, 6],
  [2.71, 0.22, 4],
  [5.15, 0.1, 2.4],
  [8.4, 0.04, 1.2],
] as const
const BOWL_HZ = 196

const PHASE_HZ: Record<WellnessPhase, number> = {
  inhale: 330,
  'inhale-top': 392,
  'hold-in': 392,
  exhale: 247,
  'hold-out': 220,
}

const AMBIENT_VOLUME = 0.05
const NOISE_SECONDS = 6

export type WellnessAudio = {
  /** Campana; `soft` para los cambios dentro de una práctica. */
  bell: (soft?: boolean) => void
  /** Aviso suave al cambiar de fase, para seguirla sin mirar. */
  phase: (phase: WellnessPhase) => void
  startAmbient: () => void
  stopAmbient: () => void
  dispose: () => void
}

function createContext(): AudioContext | undefined {
  const scope = globalThis as unknown as {
    AudioContext?: typeof AudioContext
    webkitAudioContext?: typeof AudioContext
  }
  const Context = scope.AudioContext ?? scope.webkitAudioContext
  try {
    return Context && new Context()
  } catch {
    return undefined
  }
}

/** Ruido rosa (Paul Kellet, versión reducida). */
function pinkNoise(context: AudioContext): AudioBuffer {
  const length = context.sampleRate * NOISE_SECONDS
  const buffer = context.createBuffer(1, length, context.sampleRate)
  const data = buffer.getChannelData(0)
  let low = 0
  let mid = 0
  let high = 0
  for (let index = 0; index < length; index += 1) {
    const white = Math.random() * 2 - 1
    low = 0.99765 * low + white * 0.099046
    mid = 0.963 * mid + white * 0.2965164
    high = 0.57 * high + white * 1.0526913
    data[index] = (low + mid + high + white * 0.1848) * 0.2
  }
  // Funde el final con el principio: el bucle no hace clic.
  const fade = Math.floor(length / 10)
  for (let index = 0; index < fade; index += 1) {
    const mix = index / fade
    const tail = length - fade + index
    data[tail] = data[tail]! * (1 - mix) + data[index]! * mix
  }
  return buffer
}

/**
 * Sonido de Calma sintetizado con Web Audio: sin archivos y sin conexión. Hay
 * que crearlo tras un toque del usuario. Donde no haya Web Audio, calla.
 */
export function createWellnessAudio(): WellnessAudio {
  const context = createContext()
  let ambient:
    { sources: AudioScheduledSourceNode[]; gain: GainNode } | undefined

  const wake = () => {
    if (context?.state === 'suspended') {
      void context.resume().catch(() => undefined)
    }
  }

  const tone = (
    frequency: number,
    volume: number,
    attack: number,
    release: number,
  ) => {
    if (!context) return
    const now = context.currentTime
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(volume, now + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + attack + release)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(now)
    oscillator.stop(now + attack + release + 0.05)
  }

  const stopAmbient = () => {
    if (!context || !ambient) return
    const now = context.currentTime
    ambient.gain.gain.cancelScheduledValues(now)
    ambient.gain.gain.setTargetAtTime(0.0001, now, 0.4)
    for (const source of ambient.sources) source.stop(now + 2)
    ambient = undefined
  }

  return {
    bell: (soft = false) => {
      wake()
      for (const [ratio, volume, tail] of BOWL) {
        tone(BOWL_HZ * ratio, volume * (soft ? 0.12 : 0.3), 0.01, tail)
      }
    },
    phase: (phase) => {
      wake()
      tone(PHASE_HZ[phase], 0.06, 0.08, 0.7)
    },
    startAmbient: () => {
      if (!context || ambient) return
      wake()
      const now = context.currentTime
      const noise = context.createBufferSource()
      noise.buffer = pinkNoise(context)
      noise.loop = true
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 520
      // Rachas lentas: el filtro se abre y se cierra cada doce segundos.
      const gust = context.createOscillator()
      const depth = context.createGain()
      gust.frequency.value = 1 / 12
      depth.gain.value = 220
      gust.connect(depth)
      depth.connect(filter.frequency)
      const gain = context.createGain()
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(AMBIENT_VOLUME, now + 3)
      noise.connect(filter)
      filter.connect(gain)
      gain.connect(context.destination)
      noise.start(now)
      gust.start(now)
      ambient = { sources: [noise, gust], gain }
    },
    stopAmbient,
    dispose: () => {
      stopAmbient()
      void context?.close().catch(() => undefined)
    },
  }
}
