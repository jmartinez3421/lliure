let audioContext: AudioContext | undefined

function getContext(): AudioContext | undefined {
  if (typeof window === 'undefined') return undefined
  const ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  if (!ctor) return undefined
  audioContext ??= new ctor()
  return audioContext
}

/** Pit breve para marcar cambios de paso. Best-effort y sin dependencias. */
export function beep(frequency = 880, durationMs = 120): void {
  const context = getContext()
  if (!context) return
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.frequency.value = frequency
  gain.gain.value = 0.05
  oscillator.connect(gain)
  gain.connect(context.destination)
  oscillator.start()
  oscillator.stop(context.currentTime + durationMs / 1000)
}
