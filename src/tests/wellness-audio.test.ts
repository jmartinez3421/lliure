import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createWellnessAudio } from '@/infrastructure/audio/wellnessAudio'
import {
  isSpeechSupported,
  speak,
  stopSpeaking,
} from '@/infrastructure/audio/speech'

/** Doble mínimo de Web Audio: happy-dom no lo trae. */
class FakeContext {
  static last: FakeContext | undefined
  state = 'suspended'
  currentTime = 0
  sampleRate = 100
  destination = {}
  started = 0
  stopped = 0
  closed = false
  constructor() {
    FakeContext.last = this
  }
  private param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
    setTargetAtTime: vi.fn(),
  })
  private node = () => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
    gain: this.param(),
    frequency: this.param(),
    Q: this.param(),
    start: () => {
      this.started += 1
    },
    stop: () => {
      this.stopped += 1
    },
  })
  createOscillator = () => this.node()
  createGain = () => this.node()
  createBiquadFilter = () => this.node()
  createBufferSource = () => this.node()
  createBuffer = (_channels: number, length: number) => ({
    getChannelData: () => new Float32Array(length),
  })
  resume = () => {
    this.state = 'running'
    return Promise.resolve()
  }
  close = () => {
    this.closed = true
    return Promise.resolve()
  }
}

describe('sonido de Calma', () => {
  beforeEach(() => vi.stubGlobal('AudioContext', FakeContext))
  afterEach(() => vi.unstubAllGlobals())

  it('sintetiza la campana con varios armónicos', () => {
    const audio = createWellnessAudio()
    audio.bell()
    expect(FakeContext.last!.started).toBeGreaterThanOrEqual(3)
    expect(FakeContext.last!.state).toBe('running')
  })

  it('la brisa no se duplica, se para y todo se libera al salir', () => {
    const audio = createWellnessAudio()
    audio.startAmbient()
    const once = FakeContext.last!.started
    audio.startAmbient()
    expect(FakeContext.last!.started).toBe(once)
    audio.stopAmbient()
    expect(FakeContext.last!.stopped).toBe(once)
    audio.dispose()
    expect(FakeContext.last!.closed).toBe(true)
  })

  it('sin Web Audio no falla', () => {
    vi.stubGlobal('AudioContext', undefined)
    const audio = createWellnessAudio()
    expect(() => {
      audio.bell()
      audio.phase('inhale')
      audio.startAmbient()
      audio.stopAmbient()
      audio.dispose()
    }).not.toThrow()
  })
})

describe('voz del sistema', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('no existe en el WebView de Android: se avisa y no falla', () => {
    vi.stubGlobal('speechSynthesis', undefined)
    expect(isSpeechSupported()).toBe(false)
    expect(() => {
      speak('Hola', 'es')
      stopSpeaking()
    }).not.toThrow()
  })

  it('lee en el idioma de la app y corta lo anterior', () => {
    const synth = { speak: vi.fn(), cancel: vi.fn() }
    vi.stubGlobal('speechSynthesis', synth)
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      class {
        lang = ''
        rate = 1
        text: string
        constructor(text: string) {
          this.text = text
        }
      },
    )
    speak('Exhala', 'ca')
    expect(synth.cancel).toHaveBeenCalled()
    expect(synth.speak.mock.calls[0]![0]).toMatchObject({
      text: 'Exhala',
      lang: 'ca-ES',
    })
  })
})
