/** Nota de un efecto. Tiempos en segundos; volumen entre 0 y 0,5. */
type Note = {
  hz: number
  /** Frecuencia final, si la nota se desliza. */
  to?: number
  at: number
  length: number
  volume: number
  wave?: OscillatorType
}

/** Campanillas: cada una con un armónico que le da brillo de cristal. */
const chimes = (
  notes: readonly number[],
  step: number,
  length: number,
  volume: number,
): Note[] =>
  notes.flatMap((hz, index) => [
    { hz, at: index * step, length, volume },
    {
      hz: hz * 2.76,
      at: index * step,
      length: length * 0.4,
      volume: volume * 0.25,
    },
  ])

// Todo sale de la misma escala (do mayor pentatónica): los efectos combinan
// entre sí aunque coincidan.
const C5 = 523.25
const D5 = 587.33
const E5 = 659.25
const G5 = 783.99
const A5 = 880
const C6 = 1046.5
const E6 = 1318.51
const G6 = 1567.98

export const SOUNDS = {
  /** Botón principal. */
  tap: [
    { hz: 420, to: 260, at: 0, length: 0.07, volume: 0.12, wave: 'triangle' },
  ],
  /** Elección pequeña: energía del día, ponerse un accesorio. */
  pop: [{ hz: 380, to: 620, at: 0, length: 0.08, volume: 0.1 }],
  /** Tocar a Floki. */
  boop: [
    { hz: 520, to: 880, at: 0, length: 0.09, volume: 0.13 },
    { hz: 880, to: 640, at: 0.1, length: 0.12, volume: 0.1 },
  ],
  /** Empieza un ejercicio: dos golpes de madera hacia arriba. */
  step: [
    {
      hz: G5,
      to: G5 * 0.94,
      at: 0,
      length: 0.11,
      volume: 0.16,
      wave: 'triangle',
    },
    {
      hz: C6,
      to: C6 * 0.94,
      at: 0.12,
      length: 0.18,
      volume: 0.18,
      wave: 'triangle',
    },
  ],
  /** Empieza un descanso: los mismos golpes, hacia abajo. */
  rest: [
    {
      hz: G5,
      to: G5 * 0.94,
      at: 0,
      length: 0.11,
      volume: 0.13,
      wave: 'triangle',
    },
    {
      hz: D5,
      to: D5 * 0.94,
      at: 0.12,
      length: 0.2,
      volume: 0.13,
      wave: 'triangle',
    },
  ],
  /** Tres, dos, uno. */
  countdown: [
    {
      hz: A5,
      to: A5 * 0.96,
      at: 0,
      length: 0.07,
      volume: 0.11,
      wave: 'triangle',
    },
  ],
  /** Recoger cristales. */
  crystal: chimes([E6, G6, C6 * 2], 0.07, 0.35, 0.1),
  /** Comprar en la armería. */
  purchase: [
    { hz: C5, at: 0, length: 0.12, volume: 0.13, wave: 'triangle' },
    ...chimes([G5, C6, E6], 0.09, 0.4, 0.1).map((note) => ({
      ...note,
      at: note.at + 0.1,
    })),
  ],
  /** Práctica terminada. */
  finish: chimes([C5, E5, G5, C6], 0.1, 0.5, 0.09),
  /** Insignia nueva. */
  badge: [
    ...chimes([C5, G5, C6], 0.1, 0.45, 0.09),
    ...chimes([E6, G6], 0.09, 0.5, 0.07).map((note) => ({
      ...note,
      at: note.at + 0.38,
    })),
  ],
  /** Nivel nuevo: subida y acorde final. */
  levelUp: [
    ...chimes([C5, E5, G5, C6, E6], 0.09, 0.35, 0.08),
    ...[C5, G5, C6, E6].map((hz): Note => ({
      hz,
      at: 0.85,
      length: 0.9,
      volume: 0.08,
      wave: 'triangle',
    })),
  ],
} satisfies Record<string, readonly Note[]>

export type SoundName = keyof typeof SOUNDS
export const SOUND_NAMES = Object.keys(SOUNDS) as SoundName[]

/** Programa un efecto en un contexto de audio. */
export function schedule(
  context: BaseAudioContext,
  name: SoundName,
  start: number,
): void {
  for (const note of SOUNDS[name] as readonly Note[]) {
    const from = start + note.at
    const end = from + note.length
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = note.wave ?? 'sine'
    oscillator.frequency.setValueAtTime(note.hz, from)
    if (note.to) {
      oscillator.frequency.exponentialRampToValueAtTime(note.to, end)
    }
    // Ataque de 5 ms y caída exponencial: sin clics.
    gain.gain.setValueAtTime(0.0001, from)
    gain.gain.linearRampToValueAtTime(note.volume, from + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(from)
    oscillator.stop(end + 0.02)
  }
}

/** Un efecto que suena más tarde que esto ya no acompaña a nada. */
const MAX_DELAY_MS = 300

let shared: AudioContext | undefined

function sharedContext(): AudioContext | undefined {
  const scope = globalThis as unknown as {
    AudioContext?: typeof AudioContext
    webkitAudioContext?: typeof AudioContext
  }
  const Context = scope.AudioContext ?? scope.webkitAudioContext
  if (!Context) return undefined
  try {
    shared ??= new Context()
    return shared
  } catch {
    return undefined
  }
}

/**
 * Efectos de sonido del juego, sintetizados: sin archivos ni conexión. Desde la
 * interfaz usa `useFeedback`, que respeta los ajustes del usuario.
 */
export function playSound(name: SoundName): void {
  const context = sharedContext()
  if (!context) return
  const start = () => schedule(context, name, context.currentTime + 0.01)
  if (context.state === 'suspended') {
    // Bloqueado hasta un toque: lo que llega tarde se descarta, no se acumula.
    const asked = performance.now()
    context.resume().then(
      () => {
        if (performance.now() - asked <= MAX_DELAY_MS) start()
      },
      () => undefined,
    )
  } else {
    start()
  }
}
