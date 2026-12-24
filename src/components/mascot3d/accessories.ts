import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  DoubleSide,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  type Object3D,
  type Texture,
} from 'three'
import { INK } from './face'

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
  cloth(36, 5, (u, v) => {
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

/** Camuflaje oscuro: manchas de contorno limpio sobre verde oliva. */
const buffPrint = () =>
  print(2048, 256, (pen) => {
    pen.fillStyle = '#3d4632'
    pen.fillRect(0, 0, 2048, 256)
    /** Mancha irregular; la del borde se repite para que no haya costura. */
    const blot = (x: number, y: number, size: number, seed: number) => {
      for (const shift of [-2048, 0, 2048]) {
        pen.beginPath()
        const points = 9
        for (let i = 0; i <= points; i += 1) {
          const angle = (i / points) * Math.PI * 2
          const reach = size * (0.72 + 0.34 * Math.sin(i * 2.3 + seed * 1.7))
          pen.lineTo(
            x + shift + Math.cos(angle) * reach * 1.7,
            y + Math.sin(angle) * reach * 0.8,
          )
        }
        pen.fill()
      }
    }
    const layer = (
      color: string,
      count: number,
      size: number,
      seed: number,
    ) => {
      pen.fillStyle = color
      for (let i = 0; i < count; i += 1)
        blot(
          ((i + 0.5) / count) * 2048 + Math.sin(i * 4.1 + seed) * 40,
          128 + Math.sin(i * 2.7 + seed) * 104,
          size * (0.8 + 0.35 * Math.sin(i * 1.9 + seed * 2)),
          i + seed,
        )
    }
    layer('#667052', 15, 44, 1)
    layer('#262d22', 17, 46, 4)
    layer('#151a15', 13, 30, 8)
    // Sombra de los pliegues.
    pen.globalAlpha = 0.35
    pen.fillStyle = '#0c100c'
    for (const y of [56, 128, 200]) pen.fillRect(0, y, 2048, 10)
    pen.globalAlpha = 1
  })

/** Bandana tubular: rodea el cuello entero y se arruga en pliegues. */
function buff(): Object3D[] {
  return inkedCloth(buffPrint(), 40, 12, (u, v, edge, lift) => {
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

/** Tramos del halo, de una punta a la otra. */
const STEPS = 140
/**
 * Medio halo en coordenadas del pecho: arranca encima de la cabeza, por detrás,
 * baja por el lado, pasa sobre el hombro y cae por delante hasta una punta que
 * se abre hacia fuera.
 */
const SWEEP = new CatmullRomCurve3(
  (
    [
      [0, 178, -46],
      [50, 168, -46],
      [87, 126, -40],
      [87, 80, -30],
      [64, 46, -12],
      [50, 22, 18],
      [56, -8, 27],
      [82, -22, 24],
    ] as const
  ).map((point) => new Vector3(...point)),
)
/** Media anchura a lo largo de ese recorrido. */
const GIRTH = [12, 13.5, 14, 12, 8.5, 7, 5, 0.3] as const
/** Lenguas que se despegan: dónde nacen (-1 a 1), cuánto miden y su grosor. */
const LICKS = [
  [-0.62, 40, 5.5],
  [-0.49, 58, 10],
  [-0.33, 66, 11.5],
  [-0.15, 52, 10.5],
  [0.1, 58, 11],
  [0.27, 50, 10],
  [0.42, 68, 11.5],
  [0.57, 48, 7],
] as const
const LICK_STEPS = 18
/** Dónde lleva dibujadas las espirales, de -1 a 1, y su tamaño. */
const SWIRLS = [
  [-0.46, 7],
  [-0.24, 8.4],
  [-0.03, 6.6],
  [0.18, 8.2],
  [0.39, 7.8],
  [0.6, 4.6],
] as const
const SWIRL_STEPS = 22
const LILAC = '#8f82c4'
const HAZE = '#c9c3ea'

/** Cinta de dos bordes cuyos puntos se recalculan en cada fotograma. */
function strip(name: string, color: string, strands: number, steps: number) {
  const geometry = new BufferGeometry()
  const points = (steps + 1) * 2 * strands
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array(points * 3), 3),
  )
  const index: number[] = []
  for (let strand = 0; strand < strands; strand += 1)
    for (let i = 0; i < steps; i += 1) {
      const a = (strand * (steps + 1) + i) * 2
      index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
    }
  geometry.setIndex(index)
  const mesh = new Mesh(
    geometry,
    new MeshBasicMaterial({ color, side: DoubleSide }),
  )
  mesh.name = name
  mesh.frustumCulled = false
  return mesh
}

/**
 * Halo de humo: una cinta lisa y de una pieza, con llamas en el borde, sombra
 * por dentro, contorno lila y espirales dibujadas.
 */
const halo = (): Object3D[] => [
  strip('halo-line', LILAC, 1, STEPS),
  strip('halo', '#ffffff', 1, STEPS),
  strip('halo-haze', HAZE, 1, STEPS),
  strip('halo-swirls', LILAC, SWIRLS.length, SWIRL_STEPS),
  strip('halo-licks-line', LILAC, LICKS.length, LICK_STEPS),
  strip('halo-licks', '#ffffff', LICKS.length, LICK_STEPS),
]

const MAKERS: Readonly<Record<string, () => Object3D[]>> = {
  'red-bandana': buff,
  'rebel-headband': headband,
  'blizzard-goggles': goggles,
  'aurora-aura': halo,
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
    if (!(item instanceof Mesh)) return
    item.geometry.dispose()
    if (item.material instanceof Material) {
      if ('map' in item.material) (item.material.map as Texture)?.dispose()
      item.material.dispose()
    }
  })
}

const UP = new Vector3(0, 1, 0)
/** Coloca el halo alrededor de Floki, de cara a quien mira y flotando. */
export function drift(
  aura: Object3D,
  chest: Object3D,
  eye: Vector3,
  now: number,
): void {
  const world = chest.matrixWorld
  // Tumbado, lo de detrás quedaría bajo el suelo: se adelanta.
  const upright = new Vector3(0, 1, 0).transformDirection(world).y
  const lying = 54 * Math.min(1, Math.max(0, 1 - upright))
  const forward = new Vector3(0, 0, 1).transformDirection(world)

  /** Punto central del halo; `s` va de -1 a 1 pasando por encima de la cabeza. */
  const along = (s: number): Vector3 => {
    const a = Math.min(1, Math.abs(s))
    const point = SWEEP.getPoint(a)
    // Una onda lenta baja desde lo alto; las puntas son lo más suelto.
    const loose = 1.4 + a * 3.4
    point.x += Math.sin(now / 640 - a * 6) * loose * 0.7
    point.y += Math.cos(now / 780 - a * 5) * loose
    point.x *= Math.sign(s) || 1
    point.z += lying
    return point.applyMatrix4(world)
  }
  const frame = (s: number) => {
    const point = along(s)
    const toEye = eye.clone().sub(point).normalize()
    const tangent = along(Math.min(1, s + 0.01))
      .sub(along(Math.max(-1, s - 0.01)))
      .normalize()
    // Hacia fuera del arco, se mire de frente o por la espalda.
    const outward = new Vector3().crossVectors(toEye, tangent).normalize()
    if (toEye.dot(forward) < 0) outward.negate()
    return { point, toEye, tangent, outward }
  }

  const [line, white, haze, swirls, licksLine, licks] = aura.children as Mesh[]
  if (!line || !white || !haze || !swirls || !licksLine || !licks) return
  const edges = [line, white, haze].map(({ geometry }) =>
    geometry.getAttribute('position'),
  )
  for (let i = 0; i <= STEPS; i += 1) {
    const s = (i / STEPS) * 2 - 1
    const a = Math.abs(s)
    const { point, toEye, outward } = frame(s)
    const at = Math.min(0.9999, a) * (GIRTH.length - 1)
    const from = Math.floor(at)
    const half =
      (GIRTH[from]! + (GIRTH[from + 1]! - GIRTH[from]!) * (at - from)) *
      (1 + 0.13 * Math.sin(s * 17 + now / 900))
    const put = (layer: number, reach: number, push: number) =>
      [-reach, reach].forEach((offset, edge) => {
        const vertex = point
          .clone()
          .addScaledVector(outward, offset)
          .addScaledVector(toEye, push)
        edges[layer]!.setXYZ(i * 2 + edge, vertex.x, vertex.y, vertex.z)
      })
    put(0, half + 2 * Math.min(1, half / 5), -7)
    put(1, half, 0)
    const wave = 0.24 + 0.2 * Math.sin(s * 15 - now / 1100)
    // La sombra va por dentro y no sigue a las lenguas.
    const shade = point
      .clone()
      .addScaledVector(outward, -half * wave)
      .addScaledVector(toEye, 3)
    const rim = point
      .clone()
      .addScaledVector(outward, -half)
      .addScaledVector(toEye, 3)
    edges[2]!.setXYZ(i * 2, rim.x, rim.y, rim.z)
    edges[2]!.setXYZ(i * 2 + 1, shade.x, shade.y, shade.z)
  }

  // Lenguas: nacen dentro de la cinta y siguen la corriente del humo.
  const flames = [licksLine, licks].map(({ geometry }) =>
    geometry.getAttribute('position'),
  )
  LICKS.forEach(([s, length, girth], strand) => {
    const { point, toEye, tangent, outward } = frame(s)
    const side = Math.sign(s)
    const beat = now / 520 + strand * 1.9
    const reach = length * (1 + 0.14 * Math.sin(beat * 0.8))
    const spine = Array.from({ length: LICK_STEPS + 2 }, (_, i) => {
      const t = i / LICK_STEPS
      // Empieza yendo con la cinta, hacia arriba, y se separa cada vez más;
      // acaba en un gancho, como el humo cuando pierde fuerza.
      const sway = Math.sin(t * 3.6 - beat) * 4.5 * t
      return point
        .clone()
        .addScaledVector(tangent, -side * reach * (0.86 * t - 0.14 * t * t))
        .addScaledVector(outward, 4 + reach * (0.1 * t + 0.34 * t * t) + sway)
        .addScaledVector(UP, reach * 0.12 * t * t)
    })
    for (let i = 0; i <= LICK_STEPS; i += 1) {
      const t = i / LICK_STEPS
      const across = new Vector3()
        .crossVectors(toEye, spine[i + 1]!.clone().sub(spine[i]!))
        .normalize()
      // La raíz es redondeada, para no asomar por el otro lado de la cinta.
      const half = girth * (1 - t) ** 0.72 * Math.min(1, 0.3 + t * 4)
      flames.forEach((flame, layer) => {
        const wide = half + (layer === 0 ? 2 * (1 - t * 0.7) : 0)
        for (const edge of [0, 1] as const) {
          const vertex = spine[i]!.clone()
            .addScaledVector(across, edge ? wide : -wide)
            .addScaledVector(toEye, layer === 0 ? -8 : -1)
          flame.setXYZ(
            (strand * (LICK_STEPS + 1) + i) * 2 + edge,
            vertex.x,
            vertex.y,
            vertex.z,
          )
        }
      })
    }
  })

  const ink = swirls.geometry.getAttribute('position')
  SWIRLS.forEach(([s, size], strand) => {
    const { point, toEye, tangent, outward } = frame(s)
    const side = Math.sign(s)
    for (let i = 0; i <= SWIRL_STEPS; i += 1) {
      const t = i / SWIRL_STEPS
      const angle = t * Math.PI * 3.1 + 0.6
      const reach = size * (1 - t * 0.86)
      const thick = 0.95 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12))
      for (const edge of [0, 1] as const) {
        const r = reach + (edge ? thick : -thick)
        const vertex = point
          .clone()
          .addScaledVector(tangent, Math.cos(angle) * r * side)
          .addScaledVector(outward, Math.sin(angle) * r + size * 0.25)
          .addScaledVector(toEye, 5)
        ink.setXYZ(
          (strand * (SWIRL_STEPS + 1) + i) * 2 + edge,
          vertex.x,
          vertex.y,
          vertex.z,
        )
      }
    }
  })
  for (const attribute of [...edges, ...flames, ink])
    attribute.needsUpdate = true
}
