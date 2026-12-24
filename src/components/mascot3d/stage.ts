import {
  CanvasTexture,
  CircleGeometry,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  WebGLRenderer,
  type Camera,
} from 'three'
import { sampleDepth } from '@/domain/mascot/depth'
import { FIELD, eyeOf } from '@/domain/mascot/framing'
import { mirrorPose3d, solvePose3d } from '@/domain/mascot/pose3d'
import type { WolfAnimationClip, WolfOutfit } from '@/domain/mascot/types'
import meshUrl from './floki.mesh?url'
import type { Lid } from './face'
import { decodeMesh, type FlokiMesh } from './mesh-format'
import { createFloki } from './model'
import { createProp, type Prop3d } from './props'
import {
  createMonitor,
  initialLevel,
  rememberLevel,
  type Level,
} from './quality'

/** Qué se enseña y cómo. */
export type Shot = {
  readonly clip: WolfAnimationClip
  /** Hace el ejercicio con el lado izquierdo. */
  readonly mirror: boolean
  readonly paused: boolean
  /** Movimiento reducido: solo la postura clave. */
  readonly still: boolean
  readonly marks: boolean
  readonly turnable: boolean
  /**
   * Disco amplio de los ejercicios, su esterilla o, en las fotos, una sombra
   * que vale con cualquier tema.
   */
  readonly floor: 'disc' | 'mat' | 'shade'
  readonly outfit?: WolfOutfit
  /** Punto del ciclo marcado desde fuera; sustituye al reloj. */
  readonly progressAt?: () => number
  /** Al terminar un movimiento de una sola vez. */
  readonly onEnd?: () => void
  /** Al cambiar, el movimiento vuelve a empezar. */
  readonly take?: number
  /** 30 imágenes por segundo: sesiones largas. */
  readonly calm?: boolean
}

/** `covered`: otra pantalla tiene el turno. `off`: no hay 3D. */
export type SeatState = 'live' | 'covered' | 'off'

export type Seat = {
  update(shot: Shot): void
  /** Un cuarto de vuelta. */
  turn(): void
  resetView(): void
  /** Punto del ciclo; crece sin dar la vuelta. */
  progress(): number
  leave(): void
}

export type Stage = {
  sit(host: HTMLElement, shot: Shot, onState: (state: SeatState) => void): Seat
  /** Una foto cuadrada, sin quitarle el turno a nadie. */
  snapshot(shot: Shot, size: number): string | undefined
  /** Para la página de revisión. */
  inspect(): { level: Level; frames: number; triangles: number }
  /** Fija un nivel sin vigilarlo ni recordarlo; sin nivel, lo suelta. */
  force(level: 'full' | 'light' | undefined): void
  dispose(): void
}

/** Lo que se usa de `WebGLRenderer`. */
export type StageRenderer = {
  readonly domElement: HTMLCanvasElement
  readonly shadowMap: { enabled: boolean }
  readonly info: { readonly render: { triangles: number; calls: number } }
  setSize(width: number, height: number, style: boolean): void
  setPixelRatio(ratio: number): void
  render(scene: Scene, camera: Camera): void
  getContext(): unknown
  dispose?(): void
}

/** Turnos: manda el último en llegar; al irse, vuelve el anterior. */
export function createSeats<T>(onChange: (active: T | undefined) => void): {
  add(item: T): () => void
} {
  const seats: { item: T }[] = []
  return {
    add(item) {
      const seat = { item }
      seats.push(seat)
      onChange(item)
      return () => {
        const index = seats.indexOf(seat)
        if (index < 0) return
        const active = index === seats.length - 1
        seats.splice(index, 1)
        if (active) onChange(seats.at(-1)?.item)
      }
    },
  }
}

const { degToRad: rad } = MathUtils
const DRAG = 0.5
/**
 * Perder la gráfica en segundo plano es normal en Android. Más de tres veces en
 * un minuto, no: este aparato no puede con ella.
 */
const MAX_LOSSES = 3
const LOSS_WINDOW = 60_000
const LIGHT_FRAME = 1000 / 30
/** La pantalla no da el fotograma en el instante exacto. */
const SLACK = 4
const BLINK_EVERY = 3900
const BLINK = 180
const RING = 36
const BARE: WolfOutfit = {}
const DISC = '#a9dccb'
const GOLD = '#e3b04a'
const MAT_SIZE = 0.72
const HALO_ROOM = 76
const SHADE = '#10181b'

type Guest = {
  readonly host: HTMLElement
  readonly onState: (state: SeatState) => void
  shot: Shot
  elapsed: number
  ended: boolean
  azimuth: number
  goal: number
}

const progressOf = ({ shot, elapsed }: Guest) =>
  shot.still
    ? (shot.clip.stillAt ?? 0)
    : (shot.progressAt?.() ?? elapsed / shot.clip.cycleDurationMs)

/** Ángulo de partida del clip, al otro lado si trabaja el izquierdo. */
const startOf = ({ clip, mirror }: Shot) =>
  (clip.depth?.camera.azimuth ?? 0) * (mirror ? -1 : 1)

function ringTexture(color: string): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const pen = canvas.getContext('2d')
  if (pen) {
    pen.lineWidth = 11
    pen.strokeStyle = color
    pen.beginPath()
    pen.arc(64, 64, 52, 0, Math.PI * 2)
    pen.stroke()
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** Un color del tema (`oklch`, mezclas…) en la forma que entiende `three`. */
function plainColor(css: string, otherwise: string): string {
  const pen = document.createElement('canvas').getContext('2d')
  if (!pen || !css.trim()) return otherwise
  pen.fillStyle = css
  pen.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = pen.getImageData(0, 0, 1, 1)?.data ?? []
  return a ? `rgb(${r}, ${g}, ${b})` : otherwise
}

/** El único escenario de la app: se muda a la pantalla que tenga el turno. */
export function createStage(
  renderer: StageRenderer,
  mesh: FlokiMesh,
  start: 'full' | 'light',
): Stage {
  const canvas = renderer.domElement
  canvas.style.cssText = 'display:block;width:100%;height:100%'
  const scene = new Scene()
  const camera = new PerspectiveCamera(FIELD, 1, 50, 2500)

  scene.add(new HemisphereLight('#ffffff', '#cdd3ee', 1.85))
  const sun = new DirectionalLight('#fffdf2', 1.6)
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.radius = 5
  sun.shadow.bias = -0.0008
  sun.shadow.normalBias = 2.5
  Object.assign(sun.shadow.camera, {
    left: -190,
    right: 190,
    top: 230,
    bottom: -140,
    near: 50,
    far: 1000,
  })
  const ground = new Mesh(
    new CircleGeometry(135, 64),
    new MeshStandardMaterial({ color: DISC, roughness: 1, transparent: true }),
  )
  ground.name = 'floor'
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  const floki = createFloki(mesh)
  scene.add(sun, sun.target, ground, floki.root)

  const rings: Sprite[] = []
  let ringMap = ringTexture('#0a8f6b')
  let ringColor = ''
  let matColor = '#dfe7e4'
  const ring = (index: number): Sprite => {
    const known = rings[index]
    if (known) return known
    const sprite = new Sprite(
      new SpriteMaterial({
        map: ringMap,
        depthTest: false,
        transparent: true,
        opacity: 0.85,
      }),
    )
    sprite.renderOrder = 10
    scene.add(sprite)
    rings.push(sprite)
    return sprite
  }

  let level: Level = start
  let monitor = createMonitor(start)
  /** Nivel puesto a mano: la vigilancia no lo toca. */
  let pinned = false
  /** Último tamaño aplicado al lienzo. */
  let fitted = ''
  let active: Guest | undefined
  const guests = new Set<Guest>()
  let props: Prop3d[] = []
  let propsOf: string | undefined
  let request = 0
  let previous: number | undefined
  let drawn = -Infinity
  let frames = 0
  let dirty = false
  let live = false
  let onScreen = true
  let tailSide: 1 | -1 = 1
  /** Vaivén del cuerpo: en pausa se queda donde estaba. */
  let sway = 0
  /** Fotograma suelto: el tiempo que se le supone. */
  const ONE_FRAME = 1000 / 60

  const visible = () => document.visibilityState !== 'hidden'
  const moving = () =>
    active !== undefined && !active.shot.paused && !active.shot.still
  const settling = () =>
    active !== undefined && Math.abs(active.goal - active.azimuth) > 0.05

  const schedule = () => {
    if (request || level === 'off' || !active || !visible() || !onScreen) return
    if (dirty || moving() || settling()) request = requestAnimationFrame(step)
  }
  /** Deja de contar el tiempo: lo siguiente no es un fotograma largo. */
  const rest = () => {
    previous = undefined
    monitor.reset()
  }

  /** Vigila de nuevo, con el listón que toca a lo que se enseña. */
  const watch = () => {
    if (level !== 'off') monitor = createMonitor(level, active?.shot.calm)
  }
  const ratio = () =>
    Math.min(window.devicePixelRatio || 1, level === 'full' ? 2 : 1.5)
  const setLevel = (next: 'full' | 'light') => {
    level = next
    watch()
    const full = next === 'full'
    floki.setLevel(next)
    renderer.shadowMap.enabled = full
    sun.castShadow = full
    renderer.setPixelRatio(ratio())
    resize()
  }
  const giveUp = () => {
    level = 'off'
    pinned = false
    rememberLevel('off')
    cancelAnimationFrame(request)
    request = 0
    canvas.remove()
    for (const guest of guests) guest.onState('off')
  }

  function resize() {
    if (!active) return
    const { clientWidth, clientHeight } = active.host
    // Cambiar el tamaño borra el lienzo: solo si hace falta, y repintando ya.
    const next = `${clientWidth}x${clientHeight}@${level}`
    if (next === fitted) return
    fitted = next
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / Math.max(1, clientHeight) || 1
    camera.updateProjectionMatrix()
    if (live) {
      draw(active, performance.now())
    } else {
      dirty = true
    }
    schedule()
  }

  const dress = ({ clip, mirror }: Shot) => {
    const wanted = `${clip.id}/${mirror}`
    if (propsOf === wanted) return
    propsOf = wanted
    for (const prop of props) {
      scene.remove(prop.object)
      prop.dispose()
    }
    props = (clip.scene ?? []).map((prop) =>
      createProp(prop, { view: clip.view, mirror }),
    )
    for (const { object } of props) scene.add(object)
  }

  const paintShot = (
    guest: Guest,
    now: number,
    /** Desde el anterior; sin él, todo aparece ya colocado. */
    passed?: number,
  ): boolean => {
    const { shot } = guest
    const sample = sampleDepth(shot.clip, progressOf(guest))
    const view = shot.clip.depth?.camera
    if (!sample || !view) return false
    dress(shot)

    floki.wear(shot.outfit ?? BARE)
    const golden = shot.floor !== 'disc' && shot.outfit?.mat === 'golden-mat'
    ground.scale.setScalar(shot.floor === 'disc' ? 1 : MAT_SIZE)
    ground.material.color.set(
      golden ? GOLD : { disc: DISC, mat: matColor, shade: SHADE }[shot.floor],
    )
    ground.material.opacity = shot.floor === 'shade' && !golden ? 0.18 : 1

    // El halo pasa por encima de la cabeza: hace falta más sitio.
    const { eye, target } = eyeOf(view, {
      turned: guest.azimuth,
      room: shot.outfit?.aura ? HALO_ROOM : 0,
    })
    camera.position.set(...eye)
    camera.lookAt(...target)
    const [sin, cos] = [
      Math.sin(rad(guest.azimuth)),
      Math.cos(rad(guest.azimuth)),
    ]
    // La luz acompaña a la cámara: la cara nunca queda en sombra.
    sun.position.set(sin * 330 - cos * 210, 430, cos * 330 + sin * 210)
    // Con margen, para que la cola no dude con la cámara justo en medio.
    if (Math.abs(camera.position.x) > 60) {
      tailSide = camera.position.x < 0 ? 1 : -1
    }

    const pose = shot.mirror ? mirrorPose3d(sample.pose) : sample.pose
    const solved = solvePose3d(pose)
    for (const prop of props)
      prop.update({ solved, pose, eye: camera.position })
    const alive = guest === active && moving()
    if (alive) sway = Math.sin(now / 520)
    const beat = now % BLINK_EVERY
    const closed =
      alive && beat < BLINK ? Math.sin((beat / BLINK) * Math.PI) : 0
    const lid: Lid = closed > 0.75 ? 2 : closed > 0.3 ? 1 : 0
    floki.apply(solved, pose, {
      sway: shot.still ? 0 : sway,
      tailSide,
      seconds: shot.still || passed === undefined ? undefined : passed / 1000,
    })
    floki.lookFrom(camera.position, shot.still ? 0 : now)
    floki.setFace(sample.expression, lid)

    const marks = shot.marks
      ? shot.clip.highlightJoints.flatMap((joint) => solved.marks[joint])
      : []
    // En primer plano, el anillo no debe tapar la articulación.
    const scale = RING * Math.min(1, view.size / 280)
    marks.forEach((position, index) => {
      ring(index).position.set(...position)
      ring(index).scale.setScalar(scale)
    })
    rings.forEach((sprite, index) => {
      sprite.visible = index < marks.length
    })

    renderer.render(scene, camera)
    return true
  }

  /** Movimiento que se dibujó por última vez en la escena viva. */
  let shown: string | undefined
  const draw = (guest: Guest, now: number, passed = 0) => {
    // Al aparecer o cambiar de movimiento, sin barridos desde la postura previa.
    const same = live && shown === guest.shot.clip.id
    if (!paintShot(guest, now, same ? passed || ONE_FRAME : undefined)) return
    shown = guest.shot.clip.id
    frames += 1
    dirty = false
    if (!live) {
      live = true
      guest.onState('live')
    }
  }

  function step(now: number) {
    request = 0
    if (!active || level === 'off') return
    const slow = level === 'light' || active.shot.calm
    if (slow && now - drawn < LIGHT_FRAME - SLACK) {
      schedule()
      return
    }
    const passed = previous === undefined ? 0 : now - previous
    previous = now
    drawn = now
    if (moving()) active.elapsed += passed
    if (settling()) {
      active.azimuth = active.shot.still
        ? active.goal
        : MathUtils.damp(active.azimuth, active.goal, 9, (passed || 16) / 1000)
    }
    draw(active, now, passed)
    const { shot } = active
    if (
      !active.ended &&
      !shot.progressAt &&
      shot.clip.loop === false &&
      progressOf(active) >= 1
    ) {
      active.ended = true
      shot.onEnd?.()
    }
    if (moving()) {
      const next = pinned ? undefined : monitor.frame(now)
      if (next === 'off') {
        giveUp()
        return
      }
      if (next === 'light') {
        rememberLevel('light')
        setLevel('light')
      }
    } else if (!settling()) {
      rest()
    }
    schedule()
  }

  const themeRing = (host: HTMLElement) => {
    const style = getComputedStyle(host)
    matColor = plainColor(
      style.getPropertyValue('--surface-tertiary'),
      matColor,
    )
    const color = style.getPropertyValue('--accent').trim()
    if (!color || color === ringColor) return
    ringColor = color
    ringMap.dispose()
    ringMap = ringTexture(color)
    for (const { material } of rings) material.map = ringMap
  }

  const resizer =
    typeof ResizeObserver === 'undefined'
      ? undefined
      : new ResizeObserver(resize)
  const watcher =
    typeof IntersectionObserver === 'undefined'
      ? undefined
      : new IntersectionObserver((entries) => {
          onScreen = entries.at(-1)?.isIntersecting ?? true
          rest()
          schedule()
        })

  /** Lleva el lienzo a la pantalla que tiene el turno. */
  const enter = (next: Guest | undefined) => {
    live = false
    onScreen = true
    fitted = ''
    rest()
    watch()
    if (!next || level === 'off') {
      canvas.remove()
      return
    }
    next.host.append(canvas)
    themeRing(next.host)
    resizer?.observe(next.host)
    watcher?.observe(next.host)
    resize()
  }
  const seats = createSeats<Guest>((next) => {
    const before = active
    if (before) {
      resizer?.unobserve(before.host)
      watcher?.unobserve(before.host)
      if (guests.has(before) && level !== 'off') before.onState('covered')
    }
    active = next
    enter(next)
  })

  const onVisibility = () => {
    rest()
    if (!visible()) {
      cancelAnimationFrame(request)
      request = 0
    } else {
      dirty = true
      schedule()
    }
  }
  /** Nivel que había al perder la gráfica: es a lo que se vuelve. */
  let lostAt: 'full' | 'light' | undefined
  let losses: number[] = []
  const onLost = (event: Event) => {
    // Android la retira en segundo plano; evitarlo por defecto permite que vuelva.
    event.preventDefault()
    if (level === 'off') return
    const now = performance.now()
    losses = [...losses.filter((at) => now - at < LOSS_WINDOW), now]
    if (losses.length > MAX_LOSSES) {
      giveUp()
      return
    }
    lostAt = level
    level = 'off'
    cancelAnimationFrame(request)
    request = 0
    canvas.remove()
    for (const guest of guests) guest.onState('off')
  }
  const onRestored = () => {
    if (!lostAt) return
    const before = lostAt
    lostAt = undefined
    setLevel(before)
    enter(active)
  }
  const theme = new MutationObserver(() => {
    if (!active) return
    themeRing(active.host)
    dirty = true
    schedule()
  })
  theme.observe(document.documentElement, {
    attributeFilter: ['class', 'data-theme', 'style'],
  })
  document.addEventListener('visibilitychange', onVisibility)
  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onRestored)
  setLevel(start)

  return {
    sit(host, shot, onState) {
      const azimuth = startOf(shot)
      const guest: Guest = {
        host,
        shot,
        onState,
        elapsed: 0,
        ended: false,
        azimuth,
        goal: azimuth,
      }
      guests.add(guest)
      if (level === 'off') onState('off')

      let dragging: { id: number; x: number } | undefined
      const down = (event: PointerEvent) => {
        if (guest.shot.turnable && !dragging)
          dragging = { id: event.pointerId, x: event.clientX }
      }
      const move = (event: PointerEvent) => {
        if (dragging?.id !== event.pointerId) return
        guest.azimuth -= (event.clientX - dragging.x) * DRAG
        guest.goal = guest.azimuth
        dragging.x = event.clientX
        dirty = true
        schedule()
      }
      const up = (event: PointerEvent) => {
        if (dragging?.id === event.pointerId) dragging = undefined
      }
      const resetView = () => {
        guest.goal = startOf(guest.shot)
        schedule()
      }
      const twice = () => {
        if (guest.shot.turnable) resetView()
      }
      host.addEventListener('pointerdown', down)
      host.addEventListener('dblclick', twice)
      // En la ventana: el dedo puede salirse del dibujo sin soltar.
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
      window.addEventListener('pointercancel', up)

      const release = seats.add(guest)
      return {
        update(next) {
          const { clip, mirror, take, calm } = guest.shot
          guest.shot = next
          if (next.clip !== clip || next.take !== take) {
            guest.elapsed = 0
            guest.ended = false
          }
          if (next.clip !== clip || next.mirror !== mirror) {
            guest.azimuth = guest.goal = startOf(next)
          }
          if (active !== guest) return
          if (next.calm !== calm) watch()
          rest()
          dirty = true
          schedule()
        },
        turn() {
          guest.goal += 90
          schedule()
        },
        resetView,
        progress: () => progressOf(guest),
        leave() {
          host.removeEventListener('pointerdown', down)
          host.removeEventListener('dblclick', twice)
          window.removeEventListener('pointermove', move)
          window.removeEventListener('pointerup', up)
          window.removeEventListener('pointercancel', up)
          guests.delete(guest)
          release()
        },
      }
    },
    snapshot(shot, size) {
      // Recién perdida, el aviso puede no haber llegado: saldría en blanco.
      const context = renderer.getContext() as Partial<WebGL2RenderingContext>
      const gone = context.isContextLost?.()
      if (level === 'off' || gone) return undefined
      const azimuth = startOf(shot)
      const side = tailSide
      const restore = floki.hold()
      // La foto mide lo que se pide, sin multiplicar por la densidad.
      renderer.setPixelRatio(1)
      renderer.setSize(size, size, false)
      camera.aspect = 1
      camera.updateProjectionMatrix()
      paintShot(
        {
          host: canvas,
          onState: () => undefined,
          shot,
          elapsed: 0,
          ended: true,
          azimuth,
          goal: azimuth,
        },
        0,
      )
      const picture = canvas.toDataURL('image/webp')
      fitted = ''
      tailSide = side
      restore()
      renderer.setPixelRatio(ratio())
      // Devuelve el tamaño y repinta lo que hubiera en pantalla.
      resize()
      return picture
    },
    inspect: () => ({
      level,
      frames,
      triangles: renderer.info.render.triangles,
    }),
    force(next) {
      pinned = next !== undefined
      if (!next) {
        rest()
        return
      }
      const wasOff = level === 'off'
      setLevel(next)
      if (wasOff) enter(active)
    },
    dispose() {
      cancelAnimationFrame(request)
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      theme.disconnect()
      resizer?.disconnect()
      watcher?.disconnect()
      canvas.remove()
      for (const prop of props) prop.dispose()
      floki.dispose()
      ringMap.dispose()
      for (const { material } of rings) material.dispose()
      ground.geometry.dispose()
      ground.material.dispose()
      renderer.dispose?.()
    },
  }
}

let loading: Promise<Stage> | undefined

/** Descarga la malla y monta el escenario, una sola vez. */
export function loadStage(): Promise<Stage> {
  loading ??= (async () => {
    const level = initialLevel()
    if (level === 'off') throw new Error('Este aparato no puede con el 3D')
    const response = await fetch(meshUrl)
    if (!response.ok) throw new Error(`floki.mesh: ${response.status}`)
    const mesh = decodeMesh(new Uint8Array(await response.arrayBuffer()))
    const renderer = new WebGLRenderer({ antialias: true, alpha: true })
    renderer.shadowMap.type = PCFShadowMap
    return createStage(renderer, mesh, level)
  })().catch((error: unknown) => {
    // Permite reintentar en la próxima visita.
    loading = undefined
    throw error
  })
  return loading
}
