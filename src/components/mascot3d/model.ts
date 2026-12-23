import {
  BackSide,
  Bone,
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  Quaternion,
  RedFormat,
  Skeleton,
  SkinnedMesh,
  Vector3,
  type Object3D,
} from 'three'
import {
  FINGER_JOINT,
  HEAD_SIZE,
  TAIL_BASE,
  TOE_JOINT,
  tailTurn,
  type Pose3d,
  type Solved3d,
  type Turn,
  type Vec3,
} from '@/domain/mascot/pose3d'
import { BONE } from '@/domain/mascot/skeleton'
import type { WolfExpression, WolfOutfit } from '@/domain/mascot/types'
import { createAccessory, disposeAccessory, drift } from './accessories'
import { INK, createFace, type Lid } from './face'
import type { FlokiMesh, MeshDetail, MeshPart } from './mesh-format'

export type FlokiModel = {
  readonly root: Group
  setLevel(level: 'full' | 'light'): void
  apply(
    solved: Solved3d,
    pose: Pose3d,
    life: {
      /** Vaivén, de -1 a 1. */
      sway: number
      /** Hacia dónde aparta la cola al tumbarse. */
      tailSide: 1 | -1
      /** Tiempo desde el fotograma anterior; sin él, llega de golpe. */
      seconds?: number
    },
  ): void
  setFace(expression: WolfExpression, lid: Lid): void
  /** Lo que lleva puesto; lo que no cambia, no se vuelve a crear. */
  wear(outfit: WolfOutfit): void
  /** Desde dónde se mira y cuándo: el halo flota de cara. */
  lookFrom(eye: Vector3, now?: number): void
  /** Guarda cómo está la cola; lo que devuelve la deja igual. */
  hold(): () => void
  dispose(): void
}

const { degToRad: rad, smoothstep } = MathUtils
const HEAD_SCALE = HEAD_SIZE
/** Con qué rapidez la cola alcanza su sitio. */
const TAIL_SPEED = 9.75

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

/** Floki en 3D, con las medidas del esqueleto del dibujo. */
export function createFloki(mesh: FlokiMesh): FlokiModel {
  const root = new Group()
  const kept: { dispose(): void }[] = []
  const keep = <T extends { dispose(): void }>(item: T): T => {
    kept.push(item)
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
  pelvis.name = 'pelvis'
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
    const a = smoothstep(y, -8, 24)
    const b = smoothstep(y, 32, 64)
    const c = smoothstep(y, 82, 102)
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

  spine.name = 'spine'
  chest.name = 'chest'
  neck.name = 'neck'
  head.name = 'head'
  chest.add(inked('ruff'))

  head.scale.setScalar(HEAD_SCALE)
  const face = createFace(mesh.face, keep)
  head.add(inked('head'), face.root)
  const ears = ([1, -1] as const).map((side) => {
    const pivot = new Group()
    pivot.position.set(side * 24, 62, -3)
    const ear = inked('ear')
    ear.rotation.set(-0.08, side * 0.3, side * -0.24)
    pivot.add(ear)
    head.add(pivot)
    return pivot
  })

  const tail = new Group()
  tail.name = 'tail'
  tail.position.set(...TAIL_BASE)
  tail.add(inked('tail'))
  pelvis.add(tail)

  const limbs = (
    ['upperArm', 'forearm', 'paw', 'thigh', 'shin', 'foot'] as const
  ).flatMap((part) =>
    (['L', 'R'] as const).map((side) => {
      const item = inked(part)
      item.name = `${part}${side}`
      root.add(item)
      return { id: `${part}${side}` as const, item }
    }),
  )

  /** Dónde cuelga cada hueco; la esterilla es cosa del escenario. */
  const places = { neck, head, aura: root }
  const worn = new Map<keyof typeof places, Object3D>()
  const takeOff = (slot: keyof typeof places) => {
    const item = worn.get(slot)
    if (!item) return
    item.removeFromParent()
    disposeAccessory(item)
    worn.delete(slot)
  }
  const digits = (['L', 'R'] as const).map((side) => {
    const hang = (name: string, limb: string, at: Vec3) => {
      const item = new Group()
      item.name = `${name}${side}`
      item.position.set(...at)
      root.getObjectByName(`${limb}${side}`)!.add(item)
      return item
    }
    const toes = hang('toes', 'foot', TOE_JOINT)
    const bigToe = hang('bigToe', 'foot', TOE_JOINT)
    // El gordo queda por dentro: al lado contrario del pie.
    const inner = side === 'L' ? -1 : 1
    for (const x of [-8.4, -2.9, 2.9, 8.4]) {
      const toe = inked('toe')
      const outer = Math.abs(x) > 5
      toe.position.x = x
      toe.rotation.y = x * 0.012
      toe.scale.z = outer ? 0.78 : 1
      const big = outer && Math.sign(x) === inner
      if (big) toe.scale.set(1.12, 1.08, 0.95)
      ;(big ? bigToe : toes).add(toe)
    }
    const fingers = hang('fingers', 'paw', FINGER_JOINT)
    fingers.add(inked('fingers'))
    return { side, toes, bigToe, fingers }
  })

  const turned = new Quaternion()
  const setTurn = (item: Object3D, [flex, twist, lean]: Turn) =>
    item.rotation.set(rad(flex), rad(twist), rad(lean), 'YXZ')

  return {
    root,
    setLevel(level) {
      for (const { mesh: body, part } of bodies)
        body.geometry = geometry(part, level)
      for (const outline of outlines) outline.castShadow = level === 'full'
    },
    apply({ bones }, pose, { sway, tailSide, seconds }) {
      pelvis.position.set(...pose.pelvis)
      pelvis.quaternion.set(...pose.turn)
      setTurn(spine, pose.spine)
      setTurn(chest, pose.chest)
      setTurn(neck, pose.neck)
      setTurn(head, pose.head)
      const air = 1 + pose.breath * 0.045
      chest.scale.set(air, 1, air)
      neck.scale.set(1 / air, 1, 1 / air)
      ears.forEach((ear, index) => {
        const droop = pose.ears?.[index] ?? 0
        ear.rotation.z = rad(sway * 1.5 + (index === 0 ? -droop : droop))
      })
      for (const { id, item } of limbs) {
        item.position.set(...bones[id].position)
        item.quaternion.set(...bones[id].rotation)
      }
      for (const { side, toes, bigToe, fingers } of digits) {
        const lift = pose.toes?.[side] ?? 0
        toes.rotation.x = -rad(lift)
        bigToe.rotation.x = -rad(pose.bigToes?.[side] ?? lift)
        // Al cerrar el puño los dedos se encogen; al abrir la mano, se estiran.
        const grip = pose.grip?.[side] ?? 0
        const shut = Math.max(0, grip)
        const open = Math.max(0, -grip)
        fingers.scale.set(
          1 + open * 0.2,
          1 - shut * 0.5 + open * 0.35,
          1 + shut * 0.45,
        )
      }
      turned.set(...tailTurn(pose.tail, tailSide, sway * 7))
      tail.quaternion.slerp(
        turned,
        seconds === undefined ? 1 : 1 - Math.exp(-TAIL_SPEED * seconds),
      )
      root.updateMatrixWorld(true)
    },
    setFace: face.set,
    wear(outfit) {
      for (const slot of ['neck', 'head', 'aura'] as const) {
        const id = outfit[slot]
        if (worn.get(slot)?.name === id) continue
        takeOff(slot)
        const item = id ? createAccessory(id) : undefined
        if (!item) continue
        places[slot].add(item)
        worn.set(slot, item)
      }
    },
    lookFrom(eye, now = 0) {
      const aura = worn.get('aura')
      if (aura) drift(aura, chest, eye, now)
    },
    hold() {
      const before = tail.quaternion.clone()
      return () => tail.quaternion.copy(before)
    },
    dispose() {
      for (const slot of worn.keys()) takeOff(slot)
      for (const item of kept) item.dispose()
    },
  }
}
