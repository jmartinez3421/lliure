import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  ConeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
  type Texture,
} from 'three'
import type { WolfExpression } from '@/domain/mascot/types'
import type { FaceRelief } from './mesh-format'

/** Contorno de tinta, el mismo en todo el dibujo. */
export const INK = '#25282d'

/** 0 abierto, 1 a medias, 2 cerrado. */
export type Lid = 0 | 1 | 2
type Patch = {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
/** Zonas de la cara donde se dibuja, en unidades de la cabeza. */
const EYE: Patch = { x: 18.5, y: 44, w: 32, h: 40 }
const TEETH: Patch = { x: 0, y: 18, w: 24, h: 14 }
const HOWL: Patch = { x: 0, y: 17, w: 26, h: 14 }
/** Píxeles por unidad. */
const SCALE = 10

export type FlokiFace = {
  readonly root: Group
  set(expression: WolfExpression, lid: Lid): void
}

function canvasTexture(
  { w, h }: Patch,
  paint: (pen: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w * SCALE
  canvas.height = h * SCALE
  const pen = canvas.getContext('2d')
  if (pen) {
    pen.scale(SCALE, SCALE)
    pen.translate(w / 2, h / 2)
    pen.lineCap = pen.lineJoin = 'round'
    paint(pen)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

/** Altura de la cara en un punto, vista de frente. */
function reliefAt(face: FaceRelief) {
  const clamp = (value: number, max: number) =>
    Math.min(max - 1.001, Math.max(0, value))
  return (x: number, y: number): number => {
    const column = clamp((x - face.x) / face.step, face.columns)
    const row = clamp((y - face.y) / face.step, face.rows)
    const [i, j] = [Math.floor(column), Math.floor(row)]
    const [u, v] = [column - i, row - j]
    const at = (di: number, dj: number) =>
      face.z[(j + dj) * face.columns + i + di]!
    return (
      (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) +
      (at(0, 1) * (1 - u) + at(1, 1) * u) * v
    )
  }
}

/** Lámina pegada a la cara, como una pegatina sobre su relieve. */
function decal(
  surface: (x: number, y: number) => number,
  { x: cx, y: cy, w, h }: Patch,
  lift: number,
): BufferGeometry {
  const n = 20
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  for (let j = 0; j <= n; j += 1)
    for (let i = 0; i <= n; i += 1) {
      const x = cx + (i / n - 0.5) * w
      const y = cy + (j / n - 0.5) * h
      const nx = (surface(x - 1, y) - surface(x + 1, y)) / 2
      const ny = (surface(x, y - 1) - surface(x, y + 1)) / 2
      const k = lift / Math.hypot(nx, ny, 1)
      position.push(x + nx * k, y + ny * k, surface(x, y) + k)
      uv.push(i / n, j / n)
      if (i < n && j < n) {
        const a = j * (n + 1) + i
        index.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1)
      }
    }
  const geometry = new BufferGeometry()
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array(position), 3),
  )
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  geometry.setIndex(index)
  return geometry
}

/**
 * Cara de Floki en coordenadas de la cabeza: macho y rebelde. Ojos rasgados de
 * párpado caído, una ceja siempre levantada y media sonrisa con colmillo.
 */
export function createFace(
  relief: FaceRelief,
  keep: <T extends { dispose(): void }>(item: T) => T,
): FlokiFace {
  const root = new Group()
  const surface = reliefAt(relief)
  const solid = (color: string) => keep(new MeshBasicMaterial({ color }))
  const line = solid(INK)
  const white = solid('#ffffff')

  const ball = keep(new SphereGeometry(1, 20, 14))
  const nose = new Mesh(ball, line)
  nose.position.set(0, 33, 53.5)
  nose.scale.set(7.4, 5.4, 5)
  const shine = new Mesh(ball, solid('#8f97a8'))
  shine.position.set(1.8, 36, 56.6)
  shine.scale.set(2, 0.9, 0.9)
  root.add(nose, shine)

  const sticker = (patch: Patch, lift: number, map: Texture) => {
    const material = keep(
      new MeshBasicMaterial({ transparent: true, depthWrite: false, map }),
    )
    const item = new Mesh(keep(decal(surface, patch, lift)), material)
    item.renderOrder = 2
    root.add(item)
    return { item, material }
  }

  const textures = new Map<string, CanvasTexture>()
  const eyeTexture = (expression: WolfExpression, lid: Lid, side: 1 | -1) => {
    const key = `${expression}/${lid}/${side}`
    const known = textures.get(key)
    if (known) return known
    const made = keep(
      canvasTexture(EYE, (pen) => {
        // X crece hacia fuera de la cara en los dos lados.
        pen.scale(side, 1)
        drawEye(pen, expression, lid, side)
      }),
    )
    textures.set(key, made)
    return made
  }
  const eyes = ([-1, 1] as const).map((side) => {
    const eye = sticker(
      { ...EYE, x: EYE.x * side },
      0.5,
      eyeTexture('smirk-rebel', 0, side),
    )
    eye.item.name = `eye${side}`
    return { side, ...eye }
  })

  const stroke = (points: readonly (readonly [number, number])[]) => {
    const curve = new CatmullRomCurve3(
      points.map(([x, y]) => new Vector3(x, y, surface(x, y) + 0.3)),
    )
    const item = new Mesh(keep(new TubeGeometry(curve, 24, 0.95, 6)), line)
    root.add(item)
    return item
  }
  stroke([
    [0, 28],
    [0, 25],
    [0, 22],
  ])
  const smirk = stroke([
    [-6, 20],
    [-3, 19.6],
    [0, 21.6],
    [5, 19],
    [10, 21],
    [14, 26],
  ])
  smirk.name = 'smirk'
  const fang = new Mesh(keep(new ConeGeometry(1.9, 4.6, 10)), white)
  fang.position.set(7.4, 17.8, surface(7.4, 18.2) + 0.4)
  fang.rotation.x = Math.PI
  const edge = new Mesh(keep(new ConeGeometry(2.8, 6.6, 10)), line)
  edge.position.set(0, 0.5, 1.6)
  fang.add(edge)
  smirk.add(fang)

  const teeth = sticker(TEETH, 0.7, keep(canvasTexture(TEETH, drawTeeth))).item
  teeth.name = 'teeth'
  teeth.visible = false

  const howl = sticker(HOWL, 0.7, keep(canvasTexture(HOWL, drawHowl))).item
  howl.name = 'howl'
  howl.visible = false
  // La lengua sobresale de verdad: es lo que se ve de perfil.
  const tongue = new Group()
  tongue.name = 'tongue'
  tongue.position.set(0, 14.5, surface(0, 14.5) + 0.4)
  tongue.rotation.x = 0.5
  const flesh = new Mesh(ball, solid('#e0808f'))
  flesh.scale.set(4.6, 7.4, 2.2)
  flesh.position.y = -5
  const rim = new Mesh(ball, line)
  rim.scale.set(5.9, 8.7, 1.9)
  rim.position.set(0, -5, -0.8)
  const crease = new Mesh(ball, solid('#b85f70'))
  crease.scale.set(0.5, 4.6, 0.6)
  crease.position.set(0, -4, 2)
  tongue.add(rim, flesh, crease)
  howl.add(tongue)

  return {
    root,
    set(expression, lid) {
      for (const { material, side } of eyes)
        material.map = eyeTexture(expression, lid, side)
      teeth.visible = expression === 'effort'
      howl.visible = expression === 'howl-happy'
      smirk.visible = !teeth.visible && !howl.visible
    },
  }
}

/** Dientes apretados, con los colmillos marcados. */
function drawTeeth(pen: CanvasRenderingContext2D) {
  const mouth = new Path2D(
    'M-9.5 -3.4Q0 -5 9.5 -3.4Q10 3.4 0 4.2Q-10 3.4 -9.5 -3.4Z',
  )
  pen.fillStyle = '#ffffff'
  pen.fill(mouth)
  pen.strokeStyle = INK
  pen.lineWidth = 0.9
  pen.stroke(
    new Path2D(
      'M-9.4 0Q0 0.8 9.4 0M-5.4 -4V3.4M-1.8 -4.2V4M1.8 -4.2V4M5.4 -4V3.4',
    ),
  )
  pen.lineWidth = 1.7
  pen.stroke(mouth)
}

/** Boca abierta de par en par, con los dos colmillos. */
function drawHowl(pen: CanvasRenderingContext2D) {
  const mouth = new Path2D(
    'M-10 -4.6Q0 -2.6 10 -4.6Q9 5.6 0 5.8Q-9 5.6 -10 -4.6Z',
  )
  pen.fillStyle = INK
  pen.fill(mouth)
  pen.fillStyle = '#ffffff'
  pen.fill(new Path2D('M-7.4 -4.4L-4.4 -3.8L-6 0ZM7.4 -4.4L4.4 -3.8L6 0Z'))
  pen.strokeStyle = INK
  pen.lineWidth = 1.7
  pen.stroke(mouth)
}

function drawEye(
  pen: CanvasRenderingContext2D,
  expression: WolfExpression,
  lid: Lid,
  side: 1 | -1,
) {
  const stroke = (path: string, width: number) => {
    pen.strokeStyle = INK
    pen.lineWidth = width
    pen.stroke(new Path2D(path))
  }
  const wink = expression === 'wink' && side === -1
  // Una ceja siempre levantada: es su gesto.
  const raised = side === 1
  const brow = (drop = 0) =>
    stroke(
      raised
        ? `M-6.5 ${-11.5 + drop}Q1 ${-17 + drop} 9 ${-12.5 + drop}`
        : `M-8 ${-8.6 + drop}Q0 ${-10.6 + drop} 9 ${-10.4 + drop}`,
      3,
    )
  if (expression === 'effort') {
    stroke('M7 -5L-5 0.5L7 5.5', 3)
    stroke('M-8 -9L8 -11.5', 3.2)
    return
  }
  if (expression === 'howl-happy' || wink) {
    stroke('M-8 3Q0 -7 8 2', 3)
    brow(-1)
    return
  }
  if (expression === 'zen-closed' || lid === 2) {
    stroke('M-8.5 1.5Q0 5.5 8.5 0', 3)
    brow(1)
    return
  }

  // Ojo rasgado: párpado casi recto que corta el iris y base redondeada.
  const heavy = expression === 'sleepy' ? 3 : raised ? 0 : 0.9
  const top = (lid === 1 ? 3.6 : 0) + heavy
  const upper = `M-8.8 ${-2.6 + top}Q-1 ${-5.4 + top} 9.2 ${-4.6 + top}`
  const eye = new Path2D(
    `${upper}Q9.4 3.4 3.4 6.4Q-5.6 8.4 -8.8 ${-2.6 + top}Z`,
  )
  pen.save()
  pen.clip(eye)
  pen.fillStyle = '#ffffff'
  pen.fillRect(-16, -16, 32, 32)
  const glow = pen.createLinearGradient(0, -5, 0, 7)
  glow.addColorStop(0, '#2e1a10')
  glow.addColorStop(0.5, '#6b3e1f')
  glow.addColorStop(1, '#a9683a')
  pen.fillStyle = glow
  pen.beginPath()
  pen.ellipse(0.2, 0.4, 5.7, 6.4, 0, 0, Math.PI * 2)
  pen.fill()
  pen.fillStyle = '#1d1512'
  pen.beginPath()
  pen.ellipse(0.2, 0.2, 2.6, 3.4, 0, 0, Math.PI * 2)
  pen.fill()
  // Un solo brillo, pequeño y del lado de la luz.
  pen.fillStyle = '#ffffff'
  pen.beginPath()
  pen.ellipse(0.2 + side * 2.3, -1.2 + top * 0.6, 1.5, 1.7, 0, 0, Math.PI * 2)
  pen.fill()
  pen.fillStyle = 'rgba(37, 40, 61, 0.28)'
  pen.fillRect(-12, -6 + top, 24, 3)
  pen.restore()
  pen.strokeStyle = INK
  pen.lineWidth = 1.1
  pen.stroke(eye)
  stroke(upper, 2.9)
  brow(expression === 'sleepy' ? 1.5 : 0)
}
