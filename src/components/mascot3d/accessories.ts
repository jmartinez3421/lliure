import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  SphereGeometry,
  Sprite,
  SRGBColorSpace,
  SpriteMaterial,
  Vector3,
  type Object3D,
  type Texture,
} from 'three'
import { INK } from './face'

const RED = '#d2483a'
const RED_DEEP = '#a83228'
const NAVY = '#2c3654'
const NAVY_DEEP = '#1f2740'
const STEEL = '#c9d1dc'
const CREAM = '#fffaf0'

type Point = readonly [x: number, y: number, z: number]

/** Tela: una superficie de `u` (0..1, a lo ancho) y `v` (0..1, a lo alto). */
function cloth(
  columns: number,
  rows: number,
  at: (u: number, v: number) => Point,
): BufferGeometry {
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  for (let j = 0; j <= rows; j += 1)
    for (let i = 0; i <= columns; i += 1) {
      position.push(...at(i / columns, j / rows))
      uv.push(i / columns, 1 - j / rows)
      if (i < columns && j < rows) {
        const a = j * (columns + 1) + i
        const below = a + columns + 1
        index.push(a, below, a + 1, a + 1, below, below + 1)
      }
    }
  const geometry = new BufferGeometry()
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array(position), 3),
  )
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/** Estampado dibujado en un lienzo de `w` × `h`. */
function print(
  w: number,
  h: number,
  paint: (pen: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const pen = canvas.getContext('2d')
  if (pen) {
    pen.lineCap = pen.lineJoin = 'round'
    paint(pen)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

/** Tela con su contorno: la misma forma, algo mayor y pegada por debajo. */
function inkedCloth(
  look: string | CanvasTexture,
  columns: number,
  rows: number,
  /** `edge` es cuánto sobresale; `lift`, cuánto se separa del cuerpo. */
  at: (u: number, v: number, edge: number, lift: number) => Point,
): Mesh[] {
  const dress = typeof look === 'string' ? { color: look } : { map: look }
  return [
    new Mesh(
      cloth(columns, rows, (u, v) => at(u, v, 0, 2)),
      new MeshToonMaterial({ ...dress, side: DoubleSide }),
    ),
    new Mesh(
      cloth(columns, rows, (u, v) => at(u, v, 1.5, 1)),
      new MeshBasicMaterial({ color: INK, side: DoubleSide }),
    ),
  ]
}

function ball(
  color: string,
  position: Point,
  scale: Point,
  flat = false,
): Mesh {
  const item = new Mesh(
    new SphereGeometry(1, 20, 14),
    flat ? new MeshBasicMaterial({ color }) : new MeshToonMaterial({ color }),
  )
  item.position.set(...position)
  item.scale.set(...scale)
  return item
}

/** Cinta alrededor del cráneo: alta en la frente y baja en la nuca. */
const around =
  (height: number, middle = 59) =>
  (u: number, v: number, edge: number, lift: number): Point => {
    const angle = u * Math.PI * 2
    const y = middle + Math.cos(angle) * 10 + (0.5 - v) * (height + edge * 2)
    // El cráneo es un elipsoide de 41 × 35 × 36 centrado en y = 41.
    const waist = Math.sqrt(Math.max(0.05, 1 - ((y - 41) / 35.4) ** 2))
    return [
      Math.sin(angle) * (41 * waist + lift),
      y,
      Math.cos(angle) * (36 * waist + lift),
    ]
  }

/** Placa de acero con remaches y un zarpazo: el emblema es suyo. */
const plateFace = () =>
  print(512, 176, (pen) => {
    pen.fillStyle = STEEL
    pen.fillRect(0, 0, 512, 176)
    // Brillo de metal en bandas planas.
    pen.fillStyle = '#e6ebf2'
    for (const x of [70, 330]) {
      pen.beginPath()
      pen.moveTo(x + 60, 0)
      pen.lineTo(x + 130, 0)
      pen.lineTo(x + 50, 176)
      pen.lineTo(x - 20, 176)
      pen.fill()
    }
    pen.fillStyle = INK
    for (const x of [30, 482])
      for (const y of [34, 88, 142]) {
        pen.beginPath()
        pen.arc(x, y, 9, 0, Math.PI * 2)
        pen.fill()
      }
    // Tres garras, gruesas en medio y afiladas en las puntas.
    for (const x of [-78, 0, 78]) {
      const long = x === 0 ? 82 : 66
      pen.beginPath()
      pen.moveTo(256 + x + 36, 88 - long)
      pen.quadraticCurveTo(256 + x + 34, 96, 256 + x - 36, 88 + long)
      pen.quadraticCurveTo(256 + x - 22, 74, 256 + x + 36, 88 - long)
      pen.fill()
    }
  })

/** Cinta ninja: tela, placa de metal y dos cabos largos al viento. */
function headband(): Object3D[] {
  const band = around(10, 60)
  // Rígida y de cara, no doblada con el cráneo: así se lee el emblema.
  const plate = (edge: number, depth: number) =>
    cloth(20, 2, (u, v) => {
      const x = (u - 0.5) * 2 * (19 + edge)
      return [x, (0.5 - v) * 2 * (7.6 + edge), depth - (x / 19) ** 2 * 5.5]
    })
  const badge = new Group()
  badge.position.set(0, 68.6, 25.4)
  badge.rotation.x = -0.4
  const steel = new Mesh(
    plate(0, 3.2),
    new MeshToonMaterial({ map: plateFace(), side: DoubleSide }),
  )
  steel.name = 'plate'
  badge.add(
    new Mesh(
      plate(1.5, 1.6),
      new MeshBasicMaterial({ color: INK, side: DoubleSide }),
    ),
    steel,
  )
  /** Cabo del nudo: largo, con caída y una onda, como si corriera aire. */
  const end = (side: 1 | -1, length: number) =>
    inkedCloth(NAVY, 4, 14, (u, v, edge, lift) => {
      const width = 3.6 + v * 2.6 + edge
      const reach = v * (length + edge) - edge
      const wave = Math.sin(v * 5 + (side === 1 ? 0 : 1.3))
      return [
        side * (2 + reach * 0.34) + wave * 3 + (u - 0.5) * 2 * width * 0.7,
        50 - reach * 0.62 + (u - 0.5) * 2 * width * 0.7 * side,
        -37 - lift - reach * 0.52 - wave * 3,
      ]
    })
  return [
    ...inkedCloth(NAVY, 40, 2, band),
    badge,
    ...end(1, 50),
    ...end(-1, 40),
    ball(INK, [0, 50, -37], [6.8, 6.2, 4.6], true),
    ball(NAVY_DEEP, [0, 50, -38.4], [5.4, 4.8, 4.4]),
  ]
}

/** Contorno redondeado de una máscara de nieve, con hueco para la nariz. */
function maskShape(
  radius: number,
  angle: number,
  halfWidth: number,
  halfHeight: number,
): readonly [x: number, y: number] {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const round = (value: number, power: number) =>
    Math.sign(value) * Math.abs(value) ** power
  const x = round(cos, 0.55) * halfWidth * radius
  const notch = sin < 0 ? 4.2 * Math.exp(-((x / 6) ** 2)) * radius : 0
  return [x, round(sin, 0.7) * halfHeight * radius + notch]
}

/** Disco con forma de máscara, abombado y curvado como la cara. */
const mask = (
  halfWidth: number,
  halfHeight: number,
  depth: number,
  bulge: number,
): BufferGeometry =>
  cloth(48, 8, (u, v) => {
    const [x, y] = maskShape(v, u * Math.PI * 2, halfWidth, halfHeight)
    return [x, y, depth - (x / 21) ** 2 * 6 + (1 - v * v) * bulge]
  })

/** La lente refleja la montaña: planos de color, sin degradados. */
const lensFace = () =>
  print(512, 256, (pen) => {
    pen.fillStyle = '#4fc7c4'
    pen.fillRect(0, 0, 512, 256)
    pen.fillStyle = '#8ff0dc'
    pen.fillRect(0, 0, 512, 104)
    pen.fillStyle = '#f7b94c'
    pen.beginPath()
    pen.arc(372, 84, 34, 0, Math.PI * 2)
    pen.fill()
    pen.fillStyle = '#23627a'
    pen.beginPath()
    pen.moveTo(0, 210)
    for (const [x, y] of [
      [96, 118],
      [150, 160],
      [238, 78],
      [330, 172],
      [402, 128],
      [512, 214],
      [512, 256],
      [0, 256],
    ] as const)
      pen.lineTo(x, y)
    pen.fill()
    pen.fillStyle = CREAM
    pen.beginPath()
    pen.moveTo(238, 78)
    pen.lineTo(276, 117)
    pen.lineTo(254, 124)
    pen.lineTo(238, 112)
    pen.lineTo(218, 128)
    pen.lineTo(199, 114)
    pen.fill()
    // Destello en diagonal.
    pen.globalAlpha = 0.75
    pen.beginPath()
    pen.moveTo(74, 0)
    pen.lineTo(128, 0)
    pen.lineTo(48, 256)
    pen.lineTo(-6, 256)
    pen.fill()
    pen.globalAlpha = 1
  })

/** Los puntos de la máscara, repartidos por el dibujo de la lente. */
function flatUv(geometry: BufferGeometry, width: number, height: number) {
  const position = geometry.getAttribute('position')
  const uv = new Float32Array(position.count * 2)
  for (let i = 0; i < position.count; i += 1) {
    uv[i * 2] = position.getX(i) / (width * 2) + 0.5
    uv[i * 2 + 1] = position.getY(i) / (height * 2) + 0.5
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2))
  return geometry
}

/** Gafas de nieve: una lente grande, montura gruesa y goma ancha. */
function goggles(): Object3D[] {
  const strap = print(1024, 96, (pen) => {
    pen.fillStyle = '#f4f1ea'
    pen.fillRect(0, 0, 1024, 96)
    pen.fillStyle = '#e2583f'
    pen.fillRect(0, 0, 1024, 22)
    pen.fillRect(0, 74, 1024, 22)
    pen.fillStyle = NAVY
    for (let x = 0; x < 1024; x += 64) {
      pen.beginPath()
      pen.moveTo(x + 8, 66)
      pen.lineTo(x + 32, 30)
      pen.lineTo(x + 56, 66)
      pen.fill()
    }
  })
  const front = new Group()
  front.position.set(0, 71.5, 17)
  front.rotation.x = -0.62
  const layer = (
    geometry: BufferGeometry,
    color: string,
    flat: boolean,
  ): Mesh =>
    new Mesh(
      geometry,
      flat
        ? new MeshBasicMaterial({ color, side: DoubleSide })
        : new MeshToonMaterial({ color, side: DoubleSide }),
    )
  const lens = new Mesh(
    flatUv(mask(24, 9.6, 11.4, 3.6), 24, 9.6),
    new MeshBasicMaterial({ map: lensFace(), side: DoubleSide }),
  )
  lens.name = 'lens'
  front.add(
    // Espuma, contorno, montura y filo interior, de atrás hacia delante.
    layer(mask(27, 12.2, 2, 2), '#5b6478', false),
    layer(mask(30.4, 14.8, 5.4, 2.4), INK, true),
    layer(mask(29, 13.4, 8, 3), '#f4f1ea', false),
    layer(mask(25.4, 10.9, 10, 3.2), INK, true),
    lens,
  )
  return [...inkedCloth(strap, 40, 2, around(9, 60)), front]
}

/** Estampado de la bandana: montes nevados, puntos y pliegues. */
const buffPrint = () =>
  print(2048, 256, (pen) => {
    pen.fillStyle = RED
    pen.fillRect(0, 0, 2048, 256)
    pen.fillStyle = RED_DEEP
    for (const y of [56, 128, 200]) pen.fillRect(0, y, 2048, 9)
    pen.fillStyle = CREAM
    for (let x = 0; x < 2048; x += 128) {
      pen.beginPath()
      pen.moveTo(x + 18, 122)
      pen.lineTo(x + 50, 74)
      pen.lineTo(x + 82, 122)
      pen.fill()
      for (const [dx, y] of [
        [106, 98],
        [50, 34],
        [114, 34],
        [18, 166],
        [82, 166],
        [50, 228],
        [114, 228],
      ] as const) {
        pen.beginPath()
        pen.arc(x + dx, y, 7, 0, Math.PI * 2)
        pen.fill()
      }
    }
  })

/** Bandana tubular: rodea el cuello entero y se arruga en pliegues. */
function buff(): Object3D[] {
  return inkedCloth(buffPrint(), 44, 14, (u, v, edge, lift) => {
    const angle = u * Math.PI * 2
    const front = Math.max(0, Math.cos(angle))
    // Tres pliegues que no van del todo rectos: es tela suelta.
    const wrinkle = Math.sin(v * Math.PI * 6 + Math.sin(angle * 2) * 0.7)
    const spread = 30 + Math.sin(v * Math.PI) * 5.5 + v * 3 + wrinkle * 1.3
    const y = 16 - v * 27 + (0.5 - v) * edge * 2 - front ** 2 * (2 + v * 8)
    return [
      Math.sin(angle) * (spread + lift + 1),
      y,
      Math.cos(angle) * (spread + lift - 1) + 1 + front * v * 4,
    ]
  })
}

/** Dibujos de la llama: pocos, como en animación limitada. */
const FLAMES = 6
const FLAME_MS = 80
/** Tamaño del lienzo de la llama. */
const [FW, FH] = [320, 400]

/** Media anchura de la llama según la altura (0 abajo, 1 en la punta). */
const GIRTH = [0.5, 0.86, 1, 0.98, 0.88, 0.72, 0.52, 0.3, 0] as const
function girth(t: number): number {
  const at = Math.min(0.9999, Math.max(0, t)) * (GIRTH.length - 1)
  const i = Math.floor(at)
  return GIRTH[i]! + (GIRTH[i + 1]! - GIRTH[i]!) * (at - i)
}

/**
 * Una llama con pocas lenguas, largas y afiladas, que se estiran hacia arriba
 * y rematan en una corona. `size` la encoge hacia dentro.
 */
function flame(
  pen: CanvasRenderingContext2D,
  color: string,
  size: number,
  frame: number,
) {
  const turn = (frame / FLAMES) * Math.PI * 2
  const base = FH - 6 - (1 - size) * 14
  const tall = (FH - 14) * (0.55 + size * 0.45)
  const wide = (FW / 2 - 4) * size * 0.8
  const point = (sign: number, across: number, t: number) =>
    [FW / 2 + sign * wide * across, base - t * tall] as const
  /** Lenguas de un lado, de abajo arriba: raíz, punta y siguiente raíz. */
  const tongues = [0, 0.16, 0.33, 0.5].map((root, i) => {
    const shake = Math.sin(turn + i * 2.4)
    return { root, tip: root + 0.36 + shake * 0.04, next: root + 0.17, shake }
  })
  const trace = (sign: 1 | -1) => {
    for (const { root, tip, next, shake } of tongues) {
      // Sube panzuda por fuera y baja casi recta por dentro.
      pen.quadraticCurveTo(
        ...point(sign, girth(root + 0.1) * 1.16, root + 0.08),
        ...point(sign, girth(tip) * 1.04 + 0.2 + shake * 0.05, tip),
      )
      pen.quadraticCurveTo(
        ...point(sign, girth(next) * 0.86, next + 0.1),
        ...point(sign, girth(next) * 0.78, next),
      )
    }
  }
  const crown = Math.sin(turn + 1) * 0.07
  pen.fillStyle = color
  for (const sign of [1, -1] as const) {
    pen.beginPath()
    pen.moveTo(FW / 2 - sign, base)
    pen.lineTo(...point(sign, 0.5, 0))
    trace(sign)
    // Corona: una lengua lateral y la punta más alta, en el centro.
    pen.quadraticCurveTo(
      ...point(sign, 0.62, 0.78),
      ...point(sign, 0.36 + sign * crown, 0.92 + sign * crown * 0.3),
    )
    pen.quadraticCurveTo(...point(sign, 0.26, 0.8), ...point(sign, 0.2, 0.78))
    pen.quadraticCurveTo(
      ...point(sign, 0.12, 0.88),
      ...point(sign, sign * crown, 1),
    )
    pen.lineTo(FW / 2 - sign, base - tall * 0.7)
    pen.closePath()
    pen.fill()
  }
}

/** Ki de aurora: violeta por fuera, verde vivo y un resplandor junto al cuerpo. */
const kiBehind = (frame: number) =>
  print(FW, FH, (pen) => {
    flame(pen, '#7a5cf5', 1, frame)
    flame(pen, '#22d3a5', 0.86, frame + 2)
    flame(pen, '#a6ffdf', 0.7, frame + 4)
    // Estelas que suben por dentro.
    pen.fillStyle = CREAM
    for (let i = 0; i < 6; i += 1) {
      const life = (i * 0.29 + frame / FLAMES) % 1
      const x = FW / 2 + (i - 2.5) * 34
      const y = FH * (0.85 - life * 0.6)
      pen.globalAlpha = 0.7 * (1 - life)
      pen.beginPath()
      pen.moveTo(x, y - 46)
      pen.quadraticCurveTo(x + 5, y, x, y + 26)
      pen.quadraticCurveTo(x - 5, y, x, y - 46)
      pen.fill()
    }
  })

/** Por delante, solo chispas que suben: no pueden tapar a Floki. */
const kiFront = (frame: number) =>
  print(FW, FH, (pen) => {
    for (let i = 0; i < 9; i += 1) {
      const life = (i * 0.37 + frame / FLAMES) % 1
      const edge = i % 2 ? 1 : -1
      const x = FW / 2 + edge * (92 + ((i * 47) % 52)) * (1 - life * 0.25)
      const y = FH - 30 - life * (FH * 0.72)
      const long = 26 * (1 - life) + 8
      pen.globalAlpha = 0.95 * (1 - life)
      pen.fillStyle = i % 3 ? '#d9fff0' : '#b9a8ff'
      pen.beginPath()
      pen.moveTo(x, y - long)
      pen.quadraticCurveTo(x + 4, y, x, y + long * 0.5)
      pen.quadraticCurveTo(x - 4, y, x, y - long)
      pen.fill()
    }
  })

function ki(): Object3D[] {
  return [kiBehind, kiFront].map((draw, index) => {
    const frames = Array.from({ length: FLAMES }, (_, i) => draw(i))
    const sprite = new Sprite(
      new SpriteMaterial({
        map: frames[0],
        transparent: true,
        depthWrite: false,
        depthTest: index === 0,
        opacity: index === 0 ? 0.86 : 1,
      }),
    )
    sprite.renderOrder = index === 0 ? -1 : 8
    sprite.userData.frames = frames
    return sprite
  })
}

const MAKERS: Readonly<Record<string, () => Object3D[]>> = {
  'red-bandana': buff,
  'rebel-headband': headband,
  'blizzard-goggles': goggles,
  'aurora-aura': ki,
}

/** Accesorio de la armería, o `undefined` si no se lleva en el cuerpo. */
export function createAccessory(id: string): Object3D | undefined {
  const parts = MAKERS[id]?.()
  if (!parts) return undefined
  const group = new Group()
  group.name = id
  group.add(...parts)
  return group
}

export function disposeAccessory(accessory: Object3D): void {
  accessory.traverse((item) => {
    if (item instanceof Mesh) {
      item.geometry.dispose()
      if (item.material instanceof Material) {
        if ('map' in item.material) (item.material.map as Texture)?.dispose()
        item.material.dispose()
      }
    } else if (item instanceof Sprite) {
      for (const frame of item.userData.frames as Texture[]) frame.dispose()
      item.material.dispose()
    }
  })
}

/** Cuánto queda el ki por detrás del cuerpo y las chispas por delante. */
const BEHIND = 130
const AHEAD = 60
const UP = new Vector3(0, 1, 0)

/**
 * Envuelve a Floki en su ki, se mire desde donde se mire: ocupa lo que ocupe la
 * postura (`points`), así vale de pie, sentado o tumbado.
 */
export function burn(
  aura: Object3D,
  points: readonly Vector3[],
  eye: Vector3,
  now: number,
): void {
  const middle = new Vector3()
  for (const point of points) middle.addScaledVector(point, 1 / points.length)
  const away = middle.clone().sub(eye)
  const distance = away.length()
  away.normalize()
  const right = new Vector3().crossVectors(away, UP).normalize()
  const across = points.map((point) => point.clone().sub(middle).dot(right))
  const top = Math.max(...points.map((point) => point.y)) + 98
  const bottom = -16
  const width = Math.max(...across) - Math.min(...across) + 262
  const center = middle
    .clone()
    .addScaledVector(right, (Math.max(...across) + Math.min(...across)) / 2)
  center.y = (top + bottom) / 2

  aura.position.copy(center).addScaledVector(away, BEHIND)
  const frame = Math.floor(now / FLAME_MS) % FLAMES
  aura.children.forEach((item, index) => {
    if (!(item instanceof Sprite)) return
    const shift = index === 0 ? 0 : -BEHIND - AHEAD
    item.position.copy(away).multiplyScalar(shift)
    // Más lejos se ve más pequeño: se compensa para que abarque lo mismo.
    const scale = (distance + BEHIND + shift) / distance
    item.scale.set(width * scale, (top - bottom) * scale, 1)
    item.material.map = (item.userData.frames as Texture[])[frame]!
  })
}
