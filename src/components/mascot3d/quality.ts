/** Cuánto detalle aguanta el aparato; `off` es sin 3D. */
export type Level = 'full' | 'light' | 'off'

const KEY = 'lliure.floki3d.level'
/** Por debajo de esto, durante `PATIENCE`, se baja un escalón. */
const FLOOR = { full: 40, light: 20 } as const
const NEXT = { full: 'light', light: 'off' } as const
const PATIENCE = 3000
/** Un hueco así no es lentitud: la app estaba en segundo plano. */
const GAP = 500

/** Lo decidido desde que se abrió la app. */
let session: Level | undefined
/** Comprobar la gráfica crea un contexto: con una vez basta. */
let probed: boolean | undefined

/** Olvida lo aprendido en esta sesión. */
export function resetQuality(): void {
  session = probed = undefined
}

/**
 * Pinta un cuadro rojo y comprueba que llega a un lienzo normal. Hay gráficas
 * que aceptan WebGL y no enseñan nada: Floki sería un hueco vacío.
 */
function reachesScreen(): boolean {
  try {
    const source = document.createElement('canvas')
    source.width = source.height = 8
    const gl = source.getContext('webgl2')
    if (!gl) return false
    gl.clearColor(1, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    const copy = document.createElement('canvas')
    copy.width = copy.height = 8
    const pen = copy.getContext('2d')
    pen?.drawImage(source, 0, 0)
    const [red = 0, , , alpha = 0] = pen?.getImageData(4, 4, 1, 1).data ?? []
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return red > 200 && alpha > 200
  } catch {
    return false
  }
}

/** Nivel con el que empezar: lo ya decidido, lo recordado o el completo. */
export function initialLevel(): Level {
  if (session === 'light' || session === 'off') return session
  probed ??= reachesScreen()
  if (!probed) {
    session = 'off'
    return session
  }
  try {
    return localStorage.getItem(KEY) === 'light' ? 'light' : 'full'
  } catch {
    return 'full'
  }
}

/** El ligero se recuerda en este aparato; renunciar al 3D, solo esta sesión. */
export function rememberLevel(level: Level): void {
  session = level
  if (level !== 'light') return
  try {
    localStorage.setItem(KEY, level)
  } catch {
    // Sin almacenamiento se vuelve a descubrir la próxima vez.
  }
}

/** Vigila los fotogramas y dice a qué nivel bajar cuando no se llega. */
export function createMonitor(
  level: 'full' | 'light',
  /** Va a 30 a propósito: solo cuenta el límite del ligero. */
  calm = false,
): {
  frame(now: number): Level | undefined
  reset(): void
} {
  const floor = calm ? FLOOR.light : FLOOR[level]
  let from: number | undefined
  let previous = 0
  let frames = 0
  /** Desde cuándo va lento sin interrupción. */
  let slowFor = 0
  const reset = () => {
    from = undefined
    frames = 0
    slowFor = 0
  }
  return {
    reset,
    frame(now) {
      if (from === undefined || now - previous > GAP) {
        reset()
        from = previous = now
        return undefined
      }
      previous = now
      frames += 1
      const elapsed = now - from
      if (elapsed < 500) return undefined
      slowFor = (frames * 1000) / elapsed < floor ? slowFor + elapsed : 0
      from = now
      frames = 0
      return slowFor >= PATIENCE ? NEXT[level] : undefined
    },
  }
}
