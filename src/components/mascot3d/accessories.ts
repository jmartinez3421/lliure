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
  SpriteMaterial,
  Vector3,
  type Object3D,
} from 'three'
import { INK } from './face'

const RED = '#d2483a'
const LENS = '#65dec8'
const SHINE = '#fffaf0'
const AURORA = '#9b8cf0'

type Point = readonly [x: number, y: number, z: number]

/** Tela: una superficie de `u` (0..1, a lo ancho) y `v` (0..1, a lo alto). */
function cloth(
  columns: number,
  rows: number,
  at: (u: number, v: number) => Point,
): BufferGeometry {
  const position: number[] = []
  const index: number[] = []
  for (let j = 0; j <= rows; j += 1)
    for (let i = 0; i <= columns; i += 1) {
      position.push(...at(i / columns, j / rows))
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
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/** Tela con su contorno: la misma forma, algo mayor y pegada por debajo. */
function inkedCloth(
  color: string,
  columns: number,
  rows: number,
  /** `edge` es cuánto sobresale; `lift`, cuánto se separa del cuerpo. */
  at: (u: number, v: number, edge: number, lift: number) => Point,
): Mesh[] {
  return [
    new Mesh(
      cloth(columns, rows, (u, v) => at(u, v, 0, 2)),
      new MeshToonMaterial({ color, side: DoubleSide }),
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
  (height: number) =>
  (u: number, v: number, edge: number, lift: number): Point => {
    const angle = u * Math.PI * 2
    const y = 59 + Math.cos(angle) * 10 + (0.5 - v) * (height + edge * 2)
    // El cráneo es un elipsoide de 41 × 35 × 36 centrado en y = 41.
    const waist = Math.sqrt(Math.max(0.05, 1 - ((y - 41) / 35.4) ** 2))
    return [
      Math.sin(angle) * (41 * waist + lift),
      y,
      Math.cos(angle) * (36 * waist + lift),
    ]
  }

function headband(): Object3D[] {
  /** Cabo suelto del nudo, con caída. */
  const end = (side: 1 | -1) =>
    inkedCloth(RED, 6, 8, (u, v, edge, lift) => {
      const width = 4 + v * 3.5 + edge
      const reach = v * (30 + edge) - edge
      return [
        side * (2 + reach * 0.42) + (u - 0.5) * 2 * width * 0.8,
        49 - reach * 0.75 + (u - 0.5) * 2 * width * 0.5 * side,
        -36 - lift - Math.sin(v * 2.4) * 9,
      ]
    })
  return [
    ...inkedCloth(RED, 40, 2, around(8)),
    ...end(1),
    ...end(-1),
    ball(INK, [0, 49, -36.5], [7.2, 6, 4.4], true),
    ball(RED, [0, 49, -37.8], [5.8, 4.6, 4.2]),
  ]
}

function goggles(): Object3D[] {
  const lens = (side: 1 | -1) => {
    const group = new Group()
    group.position.set(side * 13.5, 68.5, 27)
    group.rotation.set(-0.62, side * 0.42, 0)
    group.add(
      ball(INK, [0, 0, 0], [13.4, 10.2, 4.6], true),
      ball(LENS, [0, 0, 1.8], [11, 7.9, 4]),
      ball(SHINE, [-3.6, 2.6, 5], [3.2, 1.3, 0.8], true),
    )
    return group
  }
  return [
    ...inkedCloth('#3b4152', 40, 2, around(7)),
    ball(INK, [0, 68, 30], [4, 2.6, 2.4], true),
    lens(1),
    lens(-1),
  ]
}

/** Pañuelo sobre la gola, en coordenadas del cuello. */
function bandana(): Object3D[] {
  return [
    ...inkedCloth(RED, 36, 3, (u, v, edge, lift) => {
      const angle = u * Math.PI * 2
      const y = 6 - v * 11 + (0.5 - v) * edge * 2
      const spread = 1 + v * 0.12
      return [
        Math.sin(angle) * (34.5 * spread + lift),
        y,
        Math.cos(angle) * (32.5 * spread + lift) + 1,
      ]
    }),
    ...inkedCloth(RED, 12, 12, (u, v, edge, lift) => {
      const half = (25 + edge * 1.6) * (1 - v) + (v === 1 ? 0 : 0.4)
      const x = (u - 0.5) * 2 * half
      return [
        x,
        -2 + edge * 0.6 - v * (32 + edge * 2.4),
        Math.sqrt(1 - (x / 38) ** 2) * 34 + v * 10 + lift,
      ]
    }),
  ]
}

function halo(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const pen = canvas.getContext('2d')
  if (pen) {
    pen.fillStyle = AURORA
    // Tres círculos planos, como en el dibujo: sin degradados.
    for (const [radius, alpha] of [
      [126, 0.2],
      [102, 0.26],
      [78, 0.32],
    ] as const) {
      pen.globalAlpha = alpha
      pen.beginPath()
      pen.arc(128, 128, radius, 0, Math.PI * 2)
      pen.fill()
    }
  }
  return new CanvasTexture(canvas)
}

const MAKERS: Readonly<Record<string, () => Object3D[]>> = {
  'red-bandana': bandana,
  'rebel-headband': headband,
  'blizzard-goggles': goggles,
  'aurora-aura': () => {
    const glow = new Sprite(
      new SpriteMaterial({ map: halo(), transparent: true, depthWrite: false }),
    )
    glow.scale.setScalar(330)
    return [glow]
  },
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
      if (item.material instanceof Material) item.material.dispose()
    } else if (item instanceof Sprite) {
      item.material.map?.dispose()
      item.material.dispose()
    }
  })
}

/** Lo que se aleja el aura del pecho, por detrás. */
const BEHIND = 130
const toward = new Vector3()

/** Pone el aura detrás del cuerpo según desde dónde se mire. */
export function placeBehind(aura: Object3D, body: Vector3, eye: Vector3): void {
  toward.subVectors(body, eye).normalize()
  aura.position.copy(body).addScaledVector(toward, BEHIND)
}
