// PRUEBA DESECHABLE: Floki en 3D, con las medidas del esqueleto actual.
// Mira a +Z; su izquierda es +X. Las unidades son las del escenario 2D.
import {
  BackSide,
  Bone,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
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
import type {
  FlokiMesh,
  MeshDetail,
  MeshPart,
} from '@/components/mascot3d/mesh-format'

type V3 = readonly [number, number, number]
const INK = '#25282d'
const step = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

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
  setLevel(level: 'full' | 'light'): void
  dispose(): void
}

export function buildFloki(mesh: FlokiMesh): Floki3d {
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
  /** Los niveles de una pieza comparten vértices. */
  const geometries = new Map<string, BufferGeometry>()
  const geometry = (part: MeshPart, detail: MeshDetail): BufferGeometry => {
    const key = `${part}/${detail}`
    const known = geometries.get(key)
    if (known) return known
    const { index, ...data } = mesh[part][detail]
    const made = keep(new BufferGeometry())
    if (detail === 'full') {
      for (const name of ['position', 'normal', 'color'] as const)
        made.setAttribute(name, new BufferAttribute(data[name], 3))
    } else {
      const base = geometry(part, 'full')
      for (const name of Object.keys(base.attributes))
        made.setAttribute(name, base.getAttribute(name))
    }
    made.setIndex(new BufferAttribute(index, 1))
    geometries.set(key, made)
    return made
  }
  const bodies: { mesh: Mesh; part: MeshPart }[] = []
  const outlines: Mesh[] = []
  const inked = (part: MeshPart): Group => {
    const group = new Group()
    const body = new Mesh(geometry(part, 'full'), paint)
    const outline = new Mesh(geometry(part, 'ink'), ink)
    // La sombra sale del contorno, que tiene muchos menos triángulos.
    outline.castShadow = true
    bodies.push({ mesh: body, part })
    outlines.push(outline)
    group.add(body, outline)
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

  const torsoGeometry = geometry('torso', 'full')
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
  const torso = new SkinnedMesh(torsoGeometry, paint)
  const torsoInk = new SkinnedMesh(geometry('torso', 'ink'), ink)
  torsoInk.castShadow = true
  bodies.push({ mesh: torso, part: 'torso' })
  outlines.push(torsoInk)
  for (const item of [torso, torsoInk]) {
    item.bind(skeleton)
    item.frustumCulled = false
    root.add(item)
  }

  chest.add(inked('ruff'))

  // Cabeza.
  head.scale.setScalar(1.1)
  head.add(inked('head'))
  const ear = (side: 1 | -1) => {
    const pivot = new Group()
    pivot.position.set(side * 24, 62, -3)
    const item = inked('ear')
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
  const { face } = mesh
  const surface = (x: number, y: number) => {
    const column = Math.min(
      face.columns - 1.001,
      Math.max(0, (x - face.x) / face.step),
    )
    const row = Math.min(
      face.rows - 1.001,
      Math.max(0, (y - face.y) / face.step),
    )
    const [i, j] = [Math.floor(column), Math.floor(row)]
    const at = (di: number, dj: number) =>
      face.z[(j + dj) * face.columns + i + di]!
    const [u, v] = [column - i, row - j]
    return (
      (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) +
      (at(0, 1) * (1 - u) + at(1, 1) * u) * v
    )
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
        const nx = (surface(x - 1, y) - surface(x + 1, y)) / 2
        const ny = (surface(x, y - 1) - surface(x, y + 1)) / 2
        const nz = 1
        const k = 0.5 / Math.hypot(nx, ny, nz)
        position.push(x + nx * k, y + ny * k, z + nz * k)
        uv.push(i / n, j / n)
        if (i < n && j < n) {
          const a = j * (n + 1) + i
          index.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1)
        }
      }
    const patch = keep(new BufferGeometry())
    patch.setAttribute(
      'position',
      new BufferAttribute(new Float32Array(position), 3),
    )
    patch.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
    patch.setIndex(index)
    const material = keep(
      new MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        map: eyeTexture('focused', 0, side),
      }),
    )
    const item = new Mesh(patch, material)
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
  tail.add(inked('tail'))
  pelvis.add(tail)

  // Patas.
  const place = (part: MeshPart) => {
    const item = inked(part)
    root.add(item)
    return item
  }
  const parts = {
    thighL: place('thigh'),
    thighR: place('thigh'),
    shinL: place('shin'),
    shinR: place('shin'),
    upperArmL: place('upperArm'),
    upperArmR: place('upperArm'),
    forearmL: place('forearm'),
    forearmR: place('forearm'),
    pawL: place('paw'),
    pawR: place('paw'),
    footL: place('foot'),
    footR: place('foot'),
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
    setLevel(level) {
      for (const { mesh: body, part } of bodies)
        body.geometry = geometry(part, level)
      for (const outline of outlines) outline.castShadow = level === 'full'
    },
    dispose() {
      for (const item of disposables) item.dispose()
    },
  }
}
