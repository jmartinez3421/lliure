import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Camera, Scene } from 'three'
import { rememberLevel } from '@/components/mascot3d/quality'
import {
  createSeats,
  createStage,
  type Shot,
  type Stage,
  type StageRenderer,
} from '@/components/mascot3d/stage'
import { exerciseClips } from '@/content/animations'
import { fakeCanvas2d, flokiMesh } from './floki-mesh'

const clip = exerciseClips.find((item) => item.id === 'glute-bridge-march')!
const other = exerciseClips.find((item) => item.id === 'hip-90-90-switch')!
const shot = (change: Partial<Shot> = {}): Shot => ({
  clip,
  mirror: false,
  paused: false,
  still: false,
  marks: true,
  turnable: true,
  ...change,
})

describe('turnos', () => {
  it('manda el último en llegar y al irse vuelve el anterior', () => {
    const turns: (string | undefined)[] = []
    const { add } = createSeats<string>((active) => turns.push(active))
    add('ficha')
    const leaveDialog = add('diálogo')
    leaveDialog()
    expect(turns).toEqual(['ficha', 'diálogo', 'ficha'])
  })

  it('irse sin tener el turno, o dos veces, no cambia nada', () => {
    const turns: (string | undefined)[] = []
    const { add } = createSeats<string>((active) => turns.push(active))
    const leavePage = add('ficha')
    const leaveDialog = add('diálogo')
    leavePage()
    leavePage()
    expect(turns).toEqual(['ficha', 'diálogo'])
    leaveDialog()
    expect(turns).toEqual(['ficha', 'diálogo', undefined])
  })
})

describe('escenario', () => {
  let frames: FrameRequestCallback[]
  let now: number
  let hidden: boolean
  let views: { x: number; y: number; z: number }[]
  let renderer: StageRenderer
  let stage: Stage
  let hosts: HTMLElement[]

  const tick = (count = 1, ms = 1000 / 60) => {
    for (let i = 0; i < count; i += 1) {
      now += ms
      for (const frame of frames.splice(0)) frame(now)
    }
  }
  const host = () => {
    const element = document.createElement('div')
    document.body.append(element)
    hosts.push(element)
    return element
  }
  const azimuth = () => {
    const { x, z } = views.at(-1)!
    return (Math.atan2(x, z) * 180) / Math.PI
  }

  beforeEach(() => {
    frames = []
    now = 0
    hidden = false
    views = []
    hosts = []
    vi.stubGlobal('Path2D', class {})
    vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) =>
      frames.push(frame),
    )
    vi.stubGlobal('cancelAnimationFrame', () => frames.splice(0))
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() =>
      hidden ? 'hidden' : 'visible',
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      (() => fakeCanvas2d()) as never,
    )
    renderer = {
      domElement: document.createElement('canvas'),
      shadowMap: { enabled: false },
      info: { render: { triangles: 0, calls: 0 } },
      setSize: vi.fn(),
      setPixelRatio: vi.fn(),
      render: vi.fn((_: Scene, camera: Camera) => {
        const { x, y, z } = camera.position
        views.push({ x, y, z })
      }),
      getContext: () => ({}) as WebGL2RenderingContext,
    }
    stage = createStage(renderer, flokiMesh, 'full')
  })
  afterEach(() => {
    stage.dispose()
    rememberLevel('full')
    hosts.forEach((element) => element.remove())
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('dibuja en la pantalla que lo pide y avisa cuando ya se ve', () => {
    const live = vi.fn()
    const page = host()
    stage.sit(page, shot(), live)
    expect(live).not.toHaveBeenCalled()
    tick(2)
    expect(page.contains(renderer.domElement)).toBe(true)
    expect(live).toHaveBeenLastCalledWith(true)
  })

  it('al cerrar el diálogo, la pantalla de debajo recupera a Floki', () => {
    const page = host()
    const pageLive = vi.fn()
    stage.sit(page, shot(), pageLive)
    tick(2)
    const dialog = host()
    const seat = stage.sit(dialog, shot({ clip: other }), vi.fn())
    tick(2)
    expect(dialog.contains(renderer.domElement)).toBe(true)
    expect(pageLive).toHaveBeenLastCalledWith(false)
    seat.leave()
    tick(2)
    expect(page.contains(renderer.domElement)).toBe(true)
    expect(pageLive).toHaveBeenLastCalledWith(true)
  })

  it('en pausa o en segundo plano no gasta fotogramas', () => {
    const seat = stage.sit(host(), shot(), vi.fn())
    tick(10)
    const running = views.length
    expect(running).toBeGreaterThan(8)
    seat.update(shot({ paused: true }))
    tick(20)
    expect(views.length).toBeLessThanOrEqual(running + 1)

    seat.update(shot())
    tick(5)
    hidden = true
    document.dispatchEvent(new Event('visibilitychange'))
    const before = views.length
    tick(20)
    expect(views.length).toBe(before)
    hidden = false
    document.dispatchEvent(new Event('visibilitychange'))
    tick(5)
    expect(views.length).toBeGreaterThan(before)
  })

  it('pausar y reanudar sigue desde el mismo punto', () => {
    const seat = stage.sit(host(), shot(), vi.fn())
    tick(61)
    const at = seat.progress()
    seat.update(shot({ paused: true }))
    tick(300)
    expect(seat.progress()).toBeCloseTo(at)
    seat.update(shot())
    tick(2)
    expect(seat.progress() - at).toBeLessThan(0.02)
  })

  it('con movimiento reducido enseña la postura clave, quieta', () => {
    const seat = stage.sit(host(), shot({ still: true }), vi.fn())
    tick(20)
    expect(views).toHaveLength(1)
    expect(seat.progress()).toBe(clip.stillAt)
  })

  it('girar da un cuarto de vuelta aunque esté en pausa, y se puede volver', () => {
    const seat = stage.sit(host(), shot({ paused: true }), vi.fn())
    tick(3)
    expect(azimuth()).toBeCloseTo(-58)
    seat.turn()
    tick(200)
    expect(azimuth()).toBeCloseTo(32, 0)
    seat.resetView()
    tick(200)
    expect(azimuth()).toBeCloseTo(-58, 0)
  })

  it('el lado izquierdo se ve desde el lado contrario', () => {
    stage.sit(host(), shot({ mirror: true, paused: true }), vi.fn())
    tick(3)
    expect(azimuth()).toBeCloseTo(58)
  })

  it('arrastrar en horizontal gira, salvo donde no toca', () => {
    const drag = (element: HTMLElement) => {
      const send = (type: string, clientX: number) =>
        element.dispatchEvent(
          new PointerEvent(type, { clientX, pointerId: 1, bubbles: true }),
        )
      send('pointerdown', 100)
      send('pointermove', 160)
      send('pointerup', 160)
      tick(200)
    }
    const page = host()
    const seat = stage.sit(page, shot({ paused: true }), vi.fn())
    tick(3)
    drag(page)
    const turned = azimuth()
    expect(turned).toBeLessThan(-70)
    seat.update(shot({ paused: true, turnable: false }))
    drag(page)
    expect(azimuth()).toBeCloseTo(turned, 0)
  })

  it('si va lento baja a ligero y, si ni así, deja paso al dibujo', () => {
    const live = vi.fn()
    stage.sit(host(), shot(), live)
    tick(150, 1000 / 30)
    expect(stage.inspect().level).toBe('light')
    expect(renderer.shadowMap.enabled).toBe(false)
    expect(live).toHaveBeenLastCalledWith(true)
    tick(60, 1000 / 10)
    expect(stage.inspect().level).toBe('off')
    expect(live).toHaveBeenLastCalledWith(false)
  })

  it('un nivel fijado no cambia aunque vaya lento, ni se recuerda', () => {
    localStorage.clear()
    stage.force('full')
    stage.sit(host(), shot(), vi.fn())
    tick(200, 1000 / 10)
    expect(stage.inspect().level).toBe('full')
    expect(localStorage.getItem('lliure.floki3d.level')).toBeNull()
    // Al soltarlo, vuelve a vigilar.
    stage.force(undefined)
    tick(60, 1000 / 10)
    expect(stage.inspect().level).toBe('light')
  })

  it('fijar un nivel recupera el 3D que se había apagado por lento', () => {
    const live = vi.fn()
    const page = host()
    stage.sit(page, shot(), live)
    tick(200, 1000 / 10)
    expect(stage.inspect().level).toBe('off')
    stage.force('light')
    tick(3, 1000 / 30)
    expect(page.contains(renderer.domElement)).toBe(true)
    expect(live).toHaveBeenLastCalledWith(true)
  })

  it('un aviso de tamaño sin cambios no borra el lienzo; uno real repinta', () => {
    let notify: () => void = () => undefined
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          notify = callback
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
    stage.dispose()
    stage = createStage(renderer, flokiMesh, 'full')
    const page = host()
    let width = 300
    Object.defineProperty(page, 'clientWidth', { get: () => width })
    Object.defineProperty(page, 'clientHeight', { get: () => 300 })
    stage.sit(page, shot({ paused: true }), vi.fn())
    tick(3)
    const sizes = vi.mocked(renderer.setSize).mock.calls.length
    const painted = views.length
    notify()
    expect(renderer.setSize).toHaveBeenCalledTimes(sizes)
    width = 200
    notify()
    expect(renderer.setSize).toHaveBeenCalledTimes(sizes + 1)
    expect(views).toHaveLength(painted + 1)
  })

  it('en ligero no pasa de 30 imágenes por segundo', () => {
    stage.force('light')
    stage.sit(host(), shot(), vi.fn())
    tick(120)
    expect(views.length).toBeGreaterThan(55)
    expect(views.length).toBeLessThan(65)
  })

  it('una foto no le quita el sitio a nadie', () => {
    const live = vi.fn()
    const page = host()
    const seat = stage.sit(page, shot({ paused: true }), live)
    tick(3)
    const before = views.length
    vi.spyOn(renderer.domElement, 'toDataURL').mockReturnValue('data:foto')
    const at = { ...other, stillAt: 0.31 }
    expect(stage.snapshot(shot({ clip: at, still: true }), 200)).toBe(
      'data:foto',
    )
    expect(page.contains(renderer.domElement)).toBe(true)
    expect(live).toHaveBeenCalledTimes(1)
    // En el mismo instante vuelve a pintar lo que había: sin parpadeo.
    expect(views).toHaveLength(before + 2)
    expect(azimuth()).toBeCloseTo(-58)
    seat.leave()
  })

  it('si el sistema retira la gráfica, vuelve el dibujo', () => {
    const live = vi.fn()
    stage.sit(host(), shot(), live)
    tick(2)
    renderer.domElement.dispatchEvent(
      new Event('webglcontextlost', { cancelable: true }),
    )
    expect(live).toHaveBeenLastCalledWith(false)
    const late = vi.fn()
    stage.sit(host(), shot(), late)
    expect(late).toHaveBeenLastCalledWith(false)
  })
})
