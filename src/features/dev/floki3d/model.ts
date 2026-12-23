// PRUEBA DESECHABLE: Floki en 3D, con las medidas del esqueleto actual.
// Mira a +Z; su izquierda es +X. Las unidades son las del escenario 2D.
import {
  BackSide,
  Bone,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  DataTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  Object3D,
  RedFormat,
  Skeleton,
  SkinnedMesh,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { BONE } from '@/domain/mascot/skeleton'
import { EYE, eyeTexture } from './eyes'
import type { WolfExpression } from '@/domain/mascot/types'
import {
  blend,
  cone,
  ellipsoid,
  mesh,
  mirror,
  type Paint,
  type Sdf,
  type V3,
} from './sdf'

const rgb = (hex: string): V3 => {
  const c = new Color(hex)
  return [c.r, c.g, c.b]
}
const SNOW = rgb('#fffaf0')
const FUR = rgb('#949bab')
const DARK = rgb('#474c5e')
const MASK = rgb('#646b7e')
const EAR = rgb('#f0aaa6')
const INK = '#25282d'

const mix = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
const step = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** Zigzag de -1 a 1: los bordes del pelaje van a mechones. */
const zig = (t: number) => Math.abs((((t % 2) + 2) % 2) - 1) * 2 - 1
const plain: Paint = () => SNOW

// ---------- Tronco ----------
const torso: Sdf = blend(
  22,
  ellipsoid([0, 1, -1], [30, 24, 25]),
  ellipsoid([0, 30, 1], [26, 36, 23]),
  ellipsoid([0, 66, 0], [33, 31, 26]),
  cone([0, 76, 1], [0, 108, 2], 26, 22),
)
/**
 * Gola: pieza aparte, separada del pecho para que el contorno dibuje cada
 * mechón. En coordenadas del pecho (que empieza en y = 48).
 */
const ruffSdf: Sdf = blend(
  3,
  ellipsoid([0, 47, 2], [31, 15, 28]),
  ...Array.from({ length: 11 }, (_, i) => {
    const a = ((i - 5) / 11) * Math.PI * 2
    const front = Math.max(0, Math.cos(a))
    const drop = (i % 2 ? 24 : 31) + front * 8
    return cone(
      [Math.sin(a) * 23, 46, Math.cos(a) * 20 + 2],
      [Math.sin(a) * 38, 46 - drop, Math.cos(a) * 34 + 3 + front * 2],
      11,
      0.4,
    )
  }),
)
const torsoPaint: Paint = (x, y, z) => {
  const back = (Math.atan2(Math.abs(x), -z) * 180) / Math.PI
  const tuft = zig(y / 8) * 9
  if (y > 60) {
    // Hombros: franja clara y, encima, el manto oscuro.
    const cape =
      step(64, 65, y - Math.abs(x) * 0.25) *
      (1 - step(84, 85, y + zig(back / 16) * 4))
    return mix(SNOW, DARK, cape * (1 - step(64, 66, back + tuft)))
  }
  const top = 1 - step(56, 57, y - Math.abs(x) * 0.1 + zig(back / 14) * 2)
  const grey = mix(SNOW, FUR, top * (1 - step(82, 84, back + tuft)))
  return mix(grey, DARK, top * (1 - step(46, 48, back + tuft)))
}

// ---------- Cabeza ----------
export const headSdf: Sdf = blend(
  5,
  blend(
    9,
    ellipsoid([0, 41, 0], [41, 35, 36]),
    mirror(ellipsoid([22, 25, 6], [20, 17, 20])),
    cone([0, 26, 22], [0, 27, 45], 17, 9.5),
    cone([0, 17, 18], [0, 18.5, 38], 12, 7),
  ),
  // Mejillas a mechones.
  mirror(cone([29, 30, -2], [57, 21, -9], 11, 0.3)),
  mirror(cone([27, 20, -1], [48, 4, -8], 10, 0.3)),
  mirror(cone([18, 14, 0], [31, -7, -4], 9, 0.3)),
)
const headPaint: Paint = (x, y, z) => {
  const ax = Math.abs(x)
  const jag = zig(ax / 6) * 2.4
  const lower = z < -8 ? 40 + step(-8, -30, z) * 12 : 30 + (ax < 14 ? 4 : 0)
  const stripe =
    y < 57 ? 3.4 + Math.max(0, 57 - y) * 0.24 : 3.4 + (y - 57) * 0.06
  let cap =
    step(lower - 0.6, lower + 0.6, y + jag) *
    step(stripe - 0.5, stripe + 0.5, ax)
  // El hocico queda crema.
  cap *= 1 - step(31, 32.5, z) * (1 - step(12, 13.5, ax))
  let color = mix(SNOW, FUR, cap)
  // Banda oscura del ojo a la oreja.
  const s = (24 - z) / 38
  const band =
    (1 - step(5.5, 6.5, Math.abs(y - (42 + s * 17)) + zig(z / 6) * 0.8)) *
    step(21, 22.5, ax) *
    step(-20, -17, z)
  color = mix(color, MASK, band)
  const spot = Math.hypot((ax - 13) / 6, (y - 61 + (ax - 13) * 0.3) / 3.4)
  return z > 0 ? mix(color, SNOW, 1 - step(0.92, 1.05, spot)) : color
}

const flat =
  (f: Sdf, k: number): Sdf =>
  (x, y, z) =>
    f(x, y, z * k) / k
const earOuter = flat(cone([0, -4, 0], [0, 36, 0], 17, 1.6), 2)
const earHollow = flat(cone([0, -6, 10], [0, 29, 10], 11, 0.5), 1.5)
const earSdf: Sdf = (x, y, z) =>
  Math.max(earOuter(x, y, z), -earHollow(x, y, z))
const earPaint: Paint = (x, y, z) => {
  const edge = Math.abs(x) / Math.max(1, 17 - ((y + 4) / 40) * 15.4)
  const rim = mix(SNOW, DARK, Math.max(step(0.72, 0.8, edge), step(27, 28, y)))
  if (z < 0) return rim
  return mix(rim, EAR, (1 - step(0.6, 0.7, edge)) * (1 - step(25, 26.5, y)))
}

// ---------- Cola: plumero enroscado sobre el lomo ----------
const TAIL: readonly (readonly [...V3, number])[] = [
  [0, 0, 4, 8],
  [0, -9, -14, 10],
  [1, -13, -33, 13],
  [3, -5, -52, 15],
  [5, 12, -60, 16],
  [6, 29, -53, 14.5],
  [6, 37, -37, 11],
  [5, 34, -24, 6],
]
const tailSdf: Sdf = (() => {
  const parts = TAIL.slice(1).map((b, i) => {
    const a = TAIL[i]!
    return cone([a[0], a[1], a[2]], [b[0], b[1], b[2]], a[3], b[3])
  })
  // Mechones hacia fuera, peinados hacia la punta.
  const tufts = TAIL.slice(2, 7).map((p) => {
    const dy = p[1] - 12
    const dz = p[2] + 36
    const l = Math.hypot(dy, dz) || 1
    const out = p[3] + 13
    return cone(
      [p[0], p[1], p[2]],
      [
        p[0] * 1.2,
        p[1] + (dy / l) * out - (dz / l) * 12,
        p[2] + (dz / l) * out + (dy / l) * 12,
      ],
      p[3] * 0.85,
      0.4,
    )
  })
  return blend(4, blend(8, ...parts), ...tufts)
})()
const tailPaint: Paint = (x, y, z) =>
  mix(DARK, SNOW, step(23, 24, -z + y * 0.15 + zig(x / 7) * 4))

// ---------- Patas ----------
/** Pata que se estrecha; `tuft` añade mechones por detrás. */
const limb = (from: number, to: number, length: number, tuft = false) => {
  const base = cone([0, 0, 0], [0, -length, 0], from, to)
  const shape = tuft
    ? blend(
        3,
        base,
        cone([0, -4, -3], [0, -21, -from - 8], from * 0.72, 0.4),
        cone([0, -17, -2], [0, -35, -from - 4], from * 0.6, 0.4),
      )
    : base
  const r = from + 3
  return mesh(
    shape,
    [-r, -length - to - 3, -r - (tuft ? 9 : 0)],
    [r, r, r],
    tuft ? 1.5 : 2.2,
    plain,
  )
}
const pawSdf = blend(
  2.2,
  ellipsoid([0, -5, 0], [10, 9, 8]),
  ...[-6.4, 0, 6.4].map((x) => cone([x, -9, 1], [x * 1.1, -14, 1.5], 4.4, 4)),
)
const footBase = blend(
  2.4,
  blend(
    8,
    ellipsoid([0, -5, -1], [9.5, 9.5, 9.5]),
    ellipsoid([0, -7, 9], [12, 8.5, 13]),
  ),
  ...[-8.4, -2.9, 2.9, 8.4].map((x) =>
    cone([x, -8, 14], [x * 1.12, -8.2, Math.abs(x) > 5 ? 20 : 23], 5, 4.7),
  ),
)
const footSdf: Sdf = (x, y, z) => Math.max(footBase(x, y, z), -13 - y)

/** Rayas entre los dedos. */
const DIGIT = rgb(INK)
const pawPaint: Paint = (x, y) =>
  mix(
    SNOW,
    DIGIT,
    (1 - step(0.4, 0.9, Math.abs(Math.abs(x) - 3.4))) * step(-11, -12, y),
  )
const footPaint: Paint = (x, y, z) =>
  mix(
    SNOW,
    DIGIT,
    (1 - step(0.4, 0.9, Math.min(Math.abs(x), Math.abs(Math.abs(x) - 6.2)))) *
      step(17, 18, z) *
      step(-12.5, -12, y),
  )

// ---------- Tinta y color plano ----------
/** Dos tonos con el corte limpio, como en un anime. */
function ramp(): DataTexture {
  const texture = new DataTexture(
    new Uint8Array([96, 96, 255, 255]),
    4,
    1,
    RedFormat,
  )
  texture.minFilter = texture.magFilter = NearestFilter
  texture.needsUpdate = true
  return texture
}

/** Contorno: la misma malla, algo más gorda y vista por dentro. */
function inkMaterial(width: number): MeshBasicMaterial {
  const material = new MeshBasicMaterial({ color: INK, side: BackSide })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `vec3 transformed = position + normal * ${width.toFixed(2)};`,
    )
  }
  return material
}

export type Floki3d = {
  root: Group
  pelvis: Bone
  spine: Bone
  chest: Bone
  neck: Bone
  head: Bone
  tail: Object3D
  ears: { L: Object3D; R: Object3D }
  parts: Record<
    `${'upperArm' | 'forearm' | 'paw' | 'thigh' | 'shin' | 'foot'}${'L' | 'R'}`,
    Object3D
  >
  setFace(expression: WolfExpression, blink: number): void
  dispose(): void
}

export function buildFloki(): Floki3d {
  const root = new Group()
  const disposables: { dispose(): void }[] = []
  const keep = <T extends { dispose(): void }>(item: T): T => {
    disposables.push(item)
    return item
  }

  const paint = keep(
    new MeshToonMaterial({ vertexColors: true, gradientMap: keep(ramp()) }),
  )
  const ink = keep(inkMaterial(1.5))
  const inked = (geometry: BufferGeometry): Group => {
    keep(geometry)
    const group = new Group()
    const body = new Mesh(geometry, paint)
    body.castShadow = true
    group.add(body, new Mesh(geometry, ink))
    return group
  }

  // Tronco con huesos.
  const bone = (parent: Object3D, x: number, y: number, z: number) => {
    const item = new Bone()
    item.position.set(x, y, z)
    parent.add(item)
    return item
  }
  const pelvis = new Bone()
  root.add(pelvis)
  const spine = bone(pelvis, 0, 8, 0)
  const chest = bone(spine, 0, BONE.spine, 0)
  const neck = bone(chest, 0, BONE.chest, 3)
  const head = bone(neck, 0, BONE.neck, 0)

  const torsoGeometry = keep(
    mesh(torso, [-42, -32, -36], [42, 134, 40], 1.7, torsoPaint),
  )
  const heights = torsoGeometry.getAttribute('position')
  const skinIndex = new Uint16Array(heights.count * 4)
  const skinWeight = new Float32Array(heights.count * 4)
  for (let i = 0; i < heights.count; i += 1) {
    const y = heights.getY(i)
    const a = step(-8, 24, y)
    const b = step(32, 64, y)
    const c = step(82, 102, y)
    skinIndex.set([0, 1, 2, 3], i * 4)
    skinWeight.set([1 - a, a * (1 - b), b * (1 - c), b * c], i * 4)
  }
  torsoGeometry.setAttribute('skinIndex', new BufferAttribute(skinIndex, 4))
  torsoGeometry.setAttribute('skinWeight', new BufferAttribute(skinWeight, 4))
  root.updateMatrixWorld(true)
  const skeleton = new Skeleton([pelvis, spine, chest, neck])
  for (const material of [paint, ink]) {
    const item = new SkinnedMesh(torsoGeometry, material)
    item.bind(skeleton)
    item.frustumCulled = false
    item.castShadow = material === paint
    root.add(item)
  }

  chest.add(inked(mesh(ruffSdf, [-46, -2, -42], [46, 66, 48], 1.6, plain)))

  // Cabeza.
  head.scale.setScalar(1.1)
  head.add(inked(mesh(headSdf, [-62, -12, -42], [62, 82, 62], 1.3, headPaint)))
  const ear = (side: 1 | -1) => {
    const pivot = new Group()
    pivot.position.set(side * 24, 62, -3)
    const item = inked(
      mesh(earSdf, [-21, -15, -13], [21, 41, 13], 0.8, earPaint),
    )
    item.rotation.set(-0.08, side * 0.3, side * -0.24)
    pivot.add(item)
    head.add(pivot)
    return pivot
  }
  const ears = { L: ear(1), R: ear(-1) }

  const solid = (color: string) => keep(new MeshBasicMaterial({ color }))
  const line = solid(INK)
  const ball = keep(new SphereGeometry(1, 28, 20))
  const orb = (material: MeshBasicMaterial, p: V3, s: V3) => {
    const item = new Mesh(ball, material)
    item.position.set(...p)
    item.scale.set(...s)
    head.add(item)
  }
  orb(line, [0, 33, 53.5], [7.4, 5.4, 5])
  orb(solid('#8f97a8'), [1.8, 36, 56.6], [2, 0.9, 0.9])

  /** Punto de la superficie de la cara visto de frente. */
  const surface = (x: number, y: number) => {
    let z = 72
    for (let i = 0; i < 80; i += 1) z -= headSdf(x, y, z) * 0.6
    return z
  }
  // Los ojos se dibujan sobre la propia cara, como en una lámina.
  const eyes = ([-1, 1] as const).map((side) => {
    const n = 20
    const position: number[] = []
    const uv: number[] = []
    const index: number[] = []
    for (let j = 0; j <= n; j += 1)
      for (let i = 0; i <= n; i += 1) {
        const x = EYE.x * side + (i / n - 0.5) * EYE.w
        const y = EYE.y + (j / n - 0.5) * EYE.h
        const z = surface(x, y)
        const e = 0.5
        const nx = headSdf(x + e, y, z) - headSdf(x - e, y, z)
        const ny = headSdf(x, y + e, z) - headSdf(x, y - e, z)
        const nz = headSdf(x, y, z + e) - headSdf(x, y, z - e)
        const k = 0.5 / (Math.hypot(nx, ny, nz) || 1)
        position.push(x + nx * k, y + ny * k, z + nz * k)
        uv.push(i / n, j / n)
        if (i < n && j < n) {
          const a = j * (n + 1) + i
          index.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1)
        }
      }
    const geometry = keep(new BufferGeometry())
    geometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array(position), 3),
    )
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
    geometry.setIndex(index)
    const material = keep(
      new MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        map: eyeTexture('focused', 0, side),
      }),
    )
    const item = new Mesh(geometry, material)
    item.renderOrder = 2
    head.add(item)
    return { material, side }
  })

  const mouth = (points: readonly (readonly [number, number])[]) => {
    const curve = new CatmullRomCurve3(
      points.map(([x, y]) => new Vector3(x, y, surface(x, y) + 0.3)),
    )
    const item = new Mesh(keep(new TubeGeometry(curve, 32, 0.95, 8)), line)
    head.add(item)
    return item
  }
  mouth([
    [0, 28],
    [0, 25],
    [0, 22],
  ])
  const smirk = mouth([
    [-6, 20],
    [-3, 19.6],
    [0, 21.6],
    [5, 19],
    [10, 21],
    [14, 26],
  ])
  // Colmillo travieso.
  const fang = new Mesh(keep(new ConeGeometry(1.9, 4.6, 10)), solid('#ffffff'))
  fang.position.set(7.4, 17.8, surface(7.4, 18.2) + 0.4)
  fang.rotation.x = Math.PI
  const edge = new Mesh(keep(new ConeGeometry(2.8, 6.6, 10)), line)
  edge.position.set(0, 0.5, 1.6)
  fang.add(edge)
  smirk.add(fang)
  const serious = mouth([
    [-7, 19],
    [-3.5, 20.8],
    [0, 21.6],
    [3.5, 20.8],
    [7, 19],
  ])

  // Cola.
  const tail = new Group()
  tail.position.set(0, 2, -18)
  tail.add(inked(mesh(tailSdf, [-24, -44, -98], [36, 74, 18], 1.9, tailPaint)))
  pelvis.add(tail)

  // Patas.
  const thigh = limb(18.5, 12.5, BONE.thigh)
  const shin = limb(12.5, 9, BONE.shin, true)
  const upperArm = limb(13.5, 10.5, BONE.upperArm)
  const forearm = limb(10.5, 8.5, BONE.forearm, true)
  const paw = mesh(pawSdf, [-15, -22, -12], [15, 8, 12], 0.9, pawPaint)
  const foot = mesh(footSdf, [-18, -16, -14], [18, 8, 31], 0.9, footPaint)
  const place = (geometry: BufferGeometry) => {
    const item = inked(geometry)
    root.add(item)
    return item
  }
  const parts = {
    thighL: place(thigh),
    thighR: place(thigh),
    shinL: place(shin),
    shinR: place(shin),
    upperArmL: place(upperArm),
    upperArmR: place(upperArm),
    forearmL: place(forearm),
    forearmR: place(forearm),
    pawL: place(paw),
    pawR: place(paw),
    footL: place(foot),
    footR: place(foot),
  }

  return {
    root,
    pelvis,
    spine,
    chest,
    neck,
    head,
    tail,
    ears,
    parts,
    setFace(expression, blink) {
      // Tres dibujos por parpadeo bastan, como en animación limitada.
      const lid = blink > 0.75 ? 2 : blink > 0.3 ? 1 : 0
      for (const { material, side } of eyes)
        material.map = eyeTexture(expression, lid, side)
      const calm = expression !== 'effort'
      smirk.visible = calm
      serious.visible = !calm
    },
    dispose() {
      for (const item of disposables) item.dispose()
    },
  }
}
