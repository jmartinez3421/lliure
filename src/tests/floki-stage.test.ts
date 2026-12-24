import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  Quaternion,
  type BufferGeometry,
  type Camera,
  type Mesh,
  type MeshStandardMaterial,
  type Object3D,
  type Scene,
  type Sprite,
} from 'three'
import { resetQuality } from '@/components/mascot3d/quality'
import {
  createSeats,
  createStage,
  type Shot,
  type Stage,
  type StageRenderer,
} from '@/components/mascot3d/stage'
import { WOLF_CLIPS } from '@/components/mascot/clips'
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
  floor: 'disc',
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
  let scene: Scene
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

  const part = (name: string): Object3D => scene.getObjectByName(name)!
  const tailNow = () => part('tail').quaternion.clone()
  const degrees = (a: Quaternion, b: Quaternion) =>
    (a.angleTo(b) * 180) / Math.PI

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
      render: vi.fn((drawn: Scene, camera: Camera) => {
        scene = drawn
        const { x, y, z } = camera.position
        views.push({ x, y, z })
      }),
      getContext: () => ({}) as WebGL2RenderingContext,
    }
    stage = createStage(renderer, flokiMesh, 'full')
  })
  afterEach(() => {
    stage.dispose()
    resetQuality()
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
    expect(live).toHaveBeenLastCalledWith('live')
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
    expect(pageLive).toHaveBeenLastCalledWith('covered')
    seat.leave()
    tick(2)
    expect(page.contains(renderer.domElement)).toBe(true)
    expect(pageLive).toHaveBeenLastCalledWith('live')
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
    expect(live).toHaveBeenLastCalledWith('live')
    tick(60, 1000 / 10)
    expect(stage.inspect().level).toBe('off')
    expect(live).toHaveBeenLastCalledWith('off')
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
    expect(live).toHaveBeenLastCalledWith('live')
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

  it('viste a Floki con lo que lleva esa pantalla y solo ahí', () => {
    const outfit = { neck: 'red-bandana', mat: 'golden-mat' }
    stage.sit(host(), shot({ outfit, floor: 'mat' }), vi.fn())
    tick(2)
    expect(part('red-bandana')).toBeDefined()
    const floor = () =>
      (part('floor') as Mesh<BufferGeometry, MeshStandardMaterial>).material
        .color
    expect(floor().getHexString()).toBe('e3b04a')
    // El ejercicio se abre encima y va sin nada.
    const seat = stage.sit(host(), shot(), vi.fn())
    tick(2)
    expect(part('red-bandana')).toBeUndefined()
    expect(floor().getHexString()).toBe('a9dccb')
    seat.leave()
    tick(2)
    expect(part('red-bandana')).toBeDefined()
  })

  it('un movimiento de una sola vez avisa al acabar, una vez', () => {
    const wink = WOLF_CLIPS.find(({ id }) => id === 'floki-tap-wink')!
    const onEnd = vi.fn()
    stage.sit(host(), shot({ clip: wink, onEnd }), vi.fn())
    tick(60)
    expect(onEnd).not.toHaveBeenCalled()
    tick(60)
    expect(onEnd).toHaveBeenCalledOnce()
  })

  it('con ritmo externo sigue ese punto y no su reloj', () => {
    const breathe = WOLF_CLIPS.find(({ id }) => id === 'floki-breathe-cycle')!
    let at = 0.25
    const seat = stage.sit(
      host(),
      shot({ clip: breathe, progressAt: () => at }),
      vi.fn(),
    )
    tick(30)
    expect(seat.progress()).toBe(0.25)
    const chest = part('chest').scale.x
    at = 1
    tick(2)
    expect(part('chest').scale.x).toBeGreaterThan(chest)
  })

  it('en calma va a 30 y no se queja de ir a 30', () => {
    stage.sit(host(), shot({ calm: true }), vi.fn())
    tick(600)
    expect(views.length).toBeLessThan(310)
    expect(stage.inspect().level).toBe('full')
    tick(60, 1000 / 10)
    expect(stage.inspect().level).not.toBe('full')
  })

  it('las fotos miden lo que se pide y su suelo vale en claro y oscuro', () => {
    vi.stubGlobal('devicePixelRatio', 3)
    stage.sit(host(), shot({ paused: true }), vi.fn())
    tick(2)
    const ratios = vi.mocked(renderer.setPixelRatio)
    ratios.mockClear()
    let floor: MeshStandardMaterial | undefined
    vi.spyOn(renderer.domElement, 'toDataURL').mockImplementation(() => {
      const { material } = part('floor') as Mesh<
        BufferGeometry,
        MeshStandardMaterial
      >
      floor = material.clone()
      return 'data:foto'
    })
    stage.snapshot(shot({ floor: 'shade', still: true }), 480)
    expect(ratios.mock.calls).toEqual([[1], [2]])
    expect(floor!.opacity).toBeLessThan(0.3)
    // Lo que había en pantalla recupera su suelo.
    const { material } = part('floor') as Mesh<
      BufferGeometry,
      MeshStandardMaterial
    >
    expect(material.opacity).toBe(1)
  })

  it('con el halo se aleja lo justo para que quepa', () => {
    const far = () => Math.hypot(views.at(-1)!.x, views.at(-1)!.z)
    const seat = stage.sit(host(), shot({ paused: true }), vi.fn())
    tick(2)
    const plain = far()
    seat.update(shot({ paused: true, outfit: { aura: 'aurora-aura' } }))
    tick(2)
    expect(far() / plain).toBeGreaterThan(1.05)
    expect(far() / plain).toBeLessThan(1.25)
  })

  it('un primer plano girado sigue mirando a su zona', () => {
    const { depth } = clip
    const close = {
      ...clip,
      depth: {
        ...depth!,
        camera: { azimuth: -90, polar: 80, focus: 20, size: 120, ahead: 60 },
      },
    }
    const seat = stage.sit(host(), shot({ clip: close, paused: true }), vi.fn())
    tick(3)
    const offset = () => {
      const { x, z } = views.at(-1)!
      return Math.hypot(x, z - 60)
    }
    const before = offset()
    seat.turn()
    tick(200)
    expect(offset()).toBeCloseTo(before, 0)
  })

  it('al pasar a un ejercicio sin objetos no queda ninguno', () => {
    const squat = exerciseClips.find(
      ({ id }) => id === 'assisted-deep-squat-hold',
    )!
    const seat = stage.sit(host(), shot({ clip: squat }), vi.fn())
    tick(2)
    expect(scene.getObjectByName('prop-box')).toBeDefined()
    seat.update(shot())
    tick(2)
    expect(scene.getObjectByName('prop-box')).toBeUndefined()
  })

  it('al pausar, la cola se queda donde estaba', () => {
    const seat = stage.sit(host(), shot({ clip: other }), vi.fn())
    // Un cuarto del vaivén: el punto más alejado del centro.
    tick(49)
    const moving = tailNow()
    seat.update(shot({ clip: other, paused: true }))
    tick(1)
    expect(degrees(moving, tailNow())).toBeLessThan(0.5)
  })

  it('la cola va igual de deprisa a 30 que a 60', () => {
    const swing = (ms: number) => {
      const seat = stage.sit(host(), shot({ clip: other }), vi.fn())
      now = 0
      tick(2, ms)
      tick(Math.round(600 / ms), ms)
      const at = tailNow()
      seat.leave()
      return at
    }
    expect(degrees(swing(1000 / 60), swing(1000 / 30))).toBeLessThan(1.5)
  })

  it('al cambiar de ejercicio la cola aparece ya colocada', () => {
    const seat = stage.sit(host(), shot({ paused: true }), vi.fn())
    tick(2)
    seat.update(shot({ clip: other, paused: true }))
    tick(1)
    const first = tailNow()
    seat.resetView()
    seat.update(shot({ clip: other, paused: true }))
    tick(60)
    expect(degrees(first, tailNow())).toBeLessThan(0.5)
  })

  it('una foto desde el otro lado no mueve la cola de la animación', () => {
    stage.sit(host(), shot({ paused: true }), vi.fn())
    tick(3)
    const before = tailNow()
    vi.spyOn(renderer.domElement, 'toDataURL').mockReturnValue('data:foto')
    stage.snapshot(shot({ mirror: true, still: true }), 200)
    expect(degrees(before, tailNow())).toBeLessThan(0.5)
  })

  it('levantar un segundo dedo no corta el giro del primero', () => {
    const page = host()
    stage.sit(page, shot({ paused: true }), vi.fn())
    tick(3)
    const send = (type: string, pointerId: number, clientX: number) =>
      page.dispatchEvent(
        new PointerEvent(type, { clientX, pointerId, bubbles: true }),
      )
    send('pointerdown', 1, 100)
    send('pointerdown', 2, 300)
    send('pointerup', 2, 300)
    send('pointermove', 1, 160)
    tick(3)
    expect(azimuth()).toBeCloseTo(-88)
  })

  it('los anillos siguen el color del tema aunque cambie en marcha', async () => {
    let accent = '#111111'
    vi.spyOn(window, 'getComputedStyle').mockImplementation(
      () => ({ getPropertyValue: () => accent }) as never,
    )
    stage.sit(host(), shot(), vi.fn())
    tick(2)
    const ring = () => {
      let found: Sprite | undefined
      scene.traverse((item) => {
        if ((item as Sprite).isSprite) found ??= item as Sprite
      })
      return found!.material.map
    }
    const before = ring()
    accent = '#eeeeee'
    document.documentElement.dataset.theme = 'prueba'
    await Promise.resolve()
    tick(2)
    expect(ring()).not.toBe(before)
    delete document.documentElement.dataset.theme
  })

  const lose = () =>
    renderer.domElement.dispatchEvent(
      new Event('webglcontextlost', { cancelable: true }),
    )
  const restore = () =>
    renderer.domElement.dispatchEvent(new Event('webglcontextrestored'))

  it('si el sistema retira la gráfica sale el respaldo; al volver, Floki', () => {
    const state = vi.fn()
    stage.sit(host(), shot(), state)
    tick(2)
    lose()
    expect(state).toHaveBeenLastCalledWith('off')
    // Quien llega mientras tanto también espera con el respaldo.
    const late = vi.fn()
    stage.sit(host(), shot(), late)
    expect(late).toHaveBeenLastCalledWith('off')
    const before = vi.mocked(renderer.render).mock.calls.length
    tick(3)
    expect(renderer.render).toHaveBeenCalledTimes(before)
    restore()
    tick(2)
    expect(late).toHaveBeenLastCalledWith('live')
    expect(stage.inspect().level).toBe('full')
  })
  it('pide que se la devuelvan: sin eso el navegador no lo intenta', () => {
    const event = new Event('webglcontextlost', { cancelable: true })
    renderer.domElement.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })
  const loseAndRecover = (times: number, minutesApart: number) => {
    const state = vi.fn()
    let clock = 0
    vi.spyOn(performance, 'now').mockImplementation(() => clock)
    stage.sit(host(), shot(), state)
    tick(2)
    for (let i = 0; i < times; i += 1) {
      clock += minutesApart * 60_000
      lose()
      restore()
      tick(2)
    }
    return state
  }
  it('si la pierde una y otra vez seguida, se queda con el respaldo', () => {
    expect(loseAndRecover(4, 0.05)).toHaveBeenLastCalledWith('off')
  })
  it('perderla de vez en cuando, en segundo plano, es lo normal', () => {
    expect(loseAndRecover(12, 30)).toHaveBeenLastCalledWith('live')
  })
  it('sin gráfica no hace fotos en blanco', () => {
    stage.sit(host(), shot(), vi.fn())
    tick(2)
    // Se ha perdido, pero el aviso del sistema aún no ha llegado.
    renderer.getContext = () =>
      ({ isContextLost: () => true }) as WebGL2RenderingContext
    expect(stage.snapshot(shot(), 100)).toBeUndefined()
  })
})
