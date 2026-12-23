import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createMonitor,
  initialLevel,
  rememberLevel,
  resetQuality,
  type Level,
} from '@/components/mascot3d/quality'

/** Pasa segundos de fotogramas a un ritmo y devuelve la última orden. */
function play(
  monitor: ReturnType<typeof createMonitor>,
  from: number,
  seconds: number,
  fps: number,
): { now: number; verdict: Level | undefined } {
  let verdict: Level | undefined
  let now = from
  for (let i = 0; i < seconds * fps; i += 1) {
    now += 1000 / fps
    verdict ??= monitor.frame(now)
  }
  return { now, verdict }
}

describe('vigilar la fluidez', () => {
  it('tres segundos por debajo de 40 bajan a ligero', () => {
    expect(play(createMonitor('full'), 0, 4, 35).verdict).toBe('light')
  })

  it('un bache corto no cambia nada', () => {
    const monitor = createMonitor('full')
    const dip = play(monitor, 0, 2.8, 35)
    expect(dip.verdict).toBeUndefined()
    expect(play(monitor, dip.now, 10, 60).verdict).toBeUndefined()
  })

  it('el ligero aguanta a 25 y se rinde a 15', () => {
    expect(play(createMonitor('light'), 0, 10, 25).verdict).toBeUndefined()
    expect(play(createMonitor('light'), 0, 4, 15).verdict).toBe('off')
  })

  it('volver de segundo plano no cuenta como lentitud', () => {
    const monitor = createMonitor('full')
    let { now } = play(monitor, 0, 1, 60)
    for (let i = 0; i < 6; i += 1) {
      now += 5000
      expect(monitor.frame(now)).toBeUndefined()
      const again = play(monitor, now, 1, 60)
      expect(again.verdict).toBeUndefined()
      now = again.now
    }
  })

  it('empezar de nuevo olvida lo anterior', () => {
    const monitor = createMonitor('full')
    const { now } = play(monitor, 0, 2.5, 30)
    monitor.reset()
    expect(play(monitor, now, 1.5, 30).verdict).toBeUndefined()
  })
})

describe('nivel de partida', () => {
  /** `pixel`: lo que llega a la pantalla después de pintar rojo. */
  const browser = ({ webgl = true, pixel = [255, 0, 0, 255] } = {}) =>
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((
      kind: string,
    ) => {
      if (kind === 'webgl2')
        return webgl
          ? { clearColor() {}, clear() {}, getExtension: () => null }
          : null
      return { drawImage() {}, getImageData: () => ({ data: pixel }) }
    }) as never)

  beforeEach(() => {
    localStorage.clear()
    resetQuality()
  })
  afterEach(() => {
    resetQuality()
    vi.restoreAllMocks()
  })

  it('sin WebGL2 no hay 3D', () => {
    browser({ webgl: false })
    expect(initialLevel()).toBe('off')
  })

  it('si lo dibujado no llega a la pantalla, no hay 3D', () => {
    browser({ pixel: [0, 0, 0, 0] })
    expect(initialLevel()).toBe('off')
  })

  it('comprueba la gráfica una sola vez', () => {
    const context = browser()
    for (let i = 0; i < 5; i += 1) initialLevel()
    const probes = context.mock.calls.filter(
      ([kind]) => (kind as string) === 'webgl2',
    )
    expect(probes).toHaveLength(1)
  })

  it('recuerda el ligero en este aparato', () => {
    browser()
    expect(initialLevel()).toBe('full')
    rememberLevel('light')
    expect(localStorage.getItem('lliure.floki3d.level')).toBe('light')
    expect(initialLevel()).toBe('light')
  })

  it('renunciar al 3D dura hasta cerrar la app', () => {
    browser()
    rememberLevel('off')
    expect(initialLevel()).toBe('off')
    expect(localStorage.getItem('lliure.floki3d.level')).toBeNull()
  })

  it('funciona aunque el almacenamiento falle', () => {
    browser()
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    expect(() => rememberLevel('light')).not.toThrow()
    expect(initialLevel()).toBe('light')
  })
})
