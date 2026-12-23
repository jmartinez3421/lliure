import {
  BackSide,
  BoxGeometry,
  CylinderGeometry,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from 'three'
import {
  FINGER_JOINT,
  add,
  rotate,
  type Bone3d,
  type Pose3d,
  type Solved3d,
  type Vec3,
} from '@/domain/mascot/pose3d'
import { BACKDROP, isBackdrop } from '@/domain/mascot/depth'
import { GROUND_Y, STAGE } from '@/domain/mascot/skeleton'
import type { SceneProp, Target, WolfView } from '@/domain/mascot/types'
import { INK } from './face'

type Moment = {
  readonly solved: Solved3d
  readonly pose: Pose3d
  /** Desde dónde se mira. */
  readonly eye: Vector3
}
export type Prop3d = {
  readonly object: Object3D
  /** Lo que se mueve con Floki o depende de la cámara. */
  update(moment: Moment): void
  dispose(): void
}
type Setting = { readonly view: WolfView; readonly mirror: boolean }
type Kind<K extends SceneProp['kind']> = Extract<SceneProp, { kind: K }>

const WOOD = '#c9a77c'
const WALL = '#d5dfe6'
const SKIRTING = '#a9b8c4'
const SEAT = '#7f93d8'
const METAL = '#5d6678'
const RUBBER = '#e3b04a'
const ELASTIC = '#a48cf0'
const LINE = 1.5
const GLASS = 0.14
/** De frente, una banda se ancla algo por delante para no cruzar el cuerpo. */
const ANCHOR = 60

const height = (y: number) => GROUND_Y - y
const ahead = (x: number) => x - STAGE / 2

/** Una pieza con su contorno de tinta. */
function inked(
  geometry: BufferGeometry,
  outline: BufferGeometry,
  color: string,
) {
  const group = new Group()
  const body = new Mesh(geometry, new MeshToonMaterial({ color }))
  body.castShadow = true
  group.add(
    body,
    new Mesh(outline, new MeshBasicMaterial({ color: INK, side: BackSide })),
  )
  return group
}
/** Bloque centrado en `at`: ancho (X), alto (Y) y fondo (Z). */
function block(size: Vec3, at: Vec3, color = WOOD): Group {
  const [w, h, d] = size
  const item = inked(
    new BoxGeometry(w, h, d),
    new BoxGeometry(w + LINE * 2, h + LINE * 2, d + LINE * 2),
    color,
  )
  item.position.set(...at)
  return item
}
const AXES: Readonly<Record<'x' | 'y' | 'z', Vec3>> = {
  x: [0, 0, Math.PI / 2],
  y: [0, 0, 0],
  z: [Math.PI / 2, 0, 0],
}
function rod(
  radius: number,
  length: number,
  axis: 'x' | 'y' | 'z',
  at: Vec3,
  color = METAL,
): Group {
  const item = inked(
    new CylinderGeometry(radius, radius, length, 20),
    new CylinderGeometry(radius + LINE, radius + LINE, length + LINE * 2, 14),
    color,
  )
  item.position.set(...at)
  item.rotation.set(...AXES[axis])
  return item
}
function sphere(radius: number, at: Vec3, color: string): Group {
  const item = inked(
    new SphereGeometry(radius, 20, 12),
    new SphereGeometry(radius + LINE, 14, 10),
    color,
  )
  item.position.set(...at)
  return item
}

/** Cierra un objeto: con nombre, y con lo que hay que liberar. */
function finish(
  kind: SceneProp['kind'],
  parts: readonly Object3D[],
  update: Prop3d['update'] = () => undefined,
): Prop3d {
  const object = new Group()
  object.name = `prop-${kind}`
  object.add(...parts)
  return {
    object,
    update,
    dispose() {
      object.traverse((item) => {
        if (!(item instanceof Mesh)) return
        item.geometry.dispose()
        if (item.material instanceof Material) item.material.dispose()
      })
    },
  }
}

/** `side`: 1 si Floki la tiene delante y -1 si la tiene a la espalda. */
function panel(
  kind: SceneProp['kind'],
  {
    face,
    side,
    across = 0,
    width = 190,
    top = 250,
    bottom = 0,
  }: {
    face: number
    side: 1 | -1
    across?: number
    width?: number
    top?: number
    bottom?: number
  },
): Prop3d {
  const slab = block(
    [width, top - bottom, 10],
    [across, (top + bottom) / 2, face + side * 5],
    WALL,
  )
  const base = block(
    [width, 16, 3],
    [across, bottom + 8, face - side * 1.5],
    SKIRTING,
  )
  const plaster = slab.children[0] as Mesh<BufferGeometry, MeshToonMaterial>
  plaster.name = 'wall'
  plaster.material.transparent = true
  const outline = slab.children[1]!
  return finish(kind, [slab, base], ({ eye }) => {
    // Con la cámara al otro lado, un cristal: se sabe que está y no tapa.
    const behind = (eye.z - face) * side > 0
    plaster.material.opacity = behind ? GLASS : 1
    plaster.material.depthWrite = !behind
    plaster.castShadow = !behind
    plaster.renderOrder = behind ? 5 : 0
    outline.visible = !behind
  })
}

const wall = ({ x, facing }: Kind<'wall'>): Prop3d =>
  panel('wall', { face: ahead(x), side: facing === 'left' ? 1 : -1 })

/** Un tablero con cuatro patas: ancho, alto y fondo, y su centro en el suelo. */
function bench([w, h, d]: Vec3, [x, z]: readonly [number, number]) {
  const top = 12
  const leg = h - top
  return [
    block([w, top, d], [x, h - top / 2, z]),
    ...([-1, 1] as const).flatMap((sx) =>
      ([-1, 1] as const).map((sz) =>
        block(
          [7, leg, 7],
          [x + sx * (w / 2 - 8), leg / 2, z + sz * (d / 2 - 7)],
        ),
      ),
    ),
  ]
}

function box(prop: Kind<'box'>, { view, mirror }: Setting): Prop3d {
  const { x, y, w, h } = prop
  if (view === 'front') {
    const across = ahead(x) + w / 2
    if (isBackdrop(prop)) {
      const top = height(y)
      return panel('box', {
        face: BACKDROP,
        side: -1,
        across,
        width: w,
        top,
        bottom: Math.max(0, top - h),
      })
    }
    // El banco de las planchas: la pierna de abajo pasa entre sus patas.
    return finish(
      'box',
      bench([w, height(y), 74], [across * (mirror ? -1 : 1), 0]),
    )
  }
  const at = ahead(x) + w / 2
  // Un poste es estrecho, para agarrarlo sin tapar a Floki.
  if (h > w * 3) {
    return finish('box', [block([36, h, w], [0, h / 2, at])])
  }
  // Escalón o cajón, macizo; una mesa, con patas.
  // Una camilla es más ancha: el brazo se apoya en ella hasta el codo.
  if (h < 100) {
    return finish('box', [block([w > 180 ? 128 : 92, h, w], [0, h / 2, at])])
  }
  return finish('box', bench([92, h, w], [0, at]))
}

function chair({ x, y }: Kind<'chair'>, { view }: Setting): Prop3d {
  const seat = height(y)
  // De perfil el respaldo queda en `x`; de frente, a la espalda.
  const [back, front] = view === 'side' ? [ahead(x), ahead(x) + 82] : [-46, 36]
  const middle = (back + front) / 2
  return finish('chair', [
    block([66, 10, front - back], [0, seat - 5, middle], SEAT),
    block([66, 34, 7], [0, seat + 64, back + 2], SEAT),
    ...([-1, 1] as const).flatMap((side) => [
      rod(3, seat - 8, 'y', [side * 28, (seat - 8) / 2, front - 7]),
      rod(3, seat + 74, 'y', [side * 28, (seat + 74) / 2, back + 4]),
    ]),
  ])
}

function bar({ y }: Kind<'bar'>): Prop3d {
  const top = height(y)
  return finish('bar', [
    rod(4, 270, 'x', [0, top, 0]),
    rod(5, top + 12, 'y', [-138, (top + 12) / 2, 0]),
    rod(5, top + 12, 'y', [138, (top + 12) / 2, 0]),
  ])
}

function ball({ x, y, r }: Kind<'ball'>, { view }: Setting): Prop3d {
  const up = height(y)
  if (view === 'front') {
    // De frente, la pelota es la que se aprieta entre las rodillas.
    const held = sphere(r, [0, 0, 0], RUBBER)
    return finish('ball', [held], ({ solved }) => {
      const { shinL, shinR } = solved.bones
      held.position
        .set(...add(shinL.position, shinR.position))
        .multiplyScalar(0.5)
    })
  }
  // Apoyado en el suelo es un rulo; contra la pared, una pelota.
  return finish('ball', [
    up <= r + 2
      ? rod(r, 92, 'x', [0, up, ahead(x)], RUBBER)
      : sphere(r, [0, up, ahead(x)], RUBBER),
  ])
}

/** `footR` → `footL` cuando trabaja el lado izquierdo. */
const swapped = (bone: string, mirror: boolean): string =>
  mirror ? bone.replace(/[LR]$/, (side) => (side === 'L' ? 'R' : 'L')) : bone

function weight(
  { kind, side }: Kind<'dumbbell' | 'kettlebell'>,
  { mirror }: Setting,
): Prop3d {
  const paw = swapped(`paw${side}`, mirror) as Bone3d
  const parts =
    kind === 'dumbbell'
      ? [
          rod(2.6, 38, 'z', [0, -8, 0]),
          rod(10, 9, 'z', [0, -8, 18]),
          rod(10, 9, 'z', [0, -8, -18]),
        ]
      : [
          inked(
            new TorusGeometry(9, 2.8, 8, 18),
            new TorusGeometry(9, 2.8 + LINE, 6, 18),
            METAL,
          ),
          sphere(14, [0, -31, 0], METAL),
        ]
  if (kind === 'kettlebell') {
    parts[0]!.position.set(0, -13, 0)
    parts[0]!.rotation.y = Math.PI / 2
  }
  const prop = finish(kind, parts, ({ solved }) => {
    const { position, rotation } = solved.bones[paw]
    prop.object.position.set(...position)
    prop.object.quaternion.set(...rotation)
  })
  return prop
}

function band({ from, to }: Kind<'band'>, { view, mirror }: Setting): Prop3d {
  // Alrededor de los dedos es una goma que se abre con la mano.
  if ('bone' in from && 'bone' in to && from.bone === to.bone) {
    const paw = swapped(from.bone.replace('fingers', 'paw'), mirror)
    const ring = inked(
      new TorusGeometry(10.5, 1.5, 8, 28),
      new TorusGeometry(10.5, 1.5 + LINE * 0.8, 8, 28),
      ELASTIC,
    )
    ring.rotation.x = Math.PI / 2
    const prop = finish('band', [ring], ({ solved, pose }) => {
      const { position, rotation } = solved.bones[paw as Bone3d]
      const grip = pose.grip?.[paw.endsWith('L') ? 'L' : 'R'] ?? 0
      prop.object.position.set(
        ...add(position, rotate(add(FINGER_JOINT, [0, -4, 1]), rotation)),
      )
      prop.object.quaternion.set(...rotation)
      ring.scale.setScalar(1 - grip * 0.22)
    })
    return prop
  }

  const sideOf = (target: Target) =>
    'bone' in target
      ? swapped(target.bone, mirror).endsWith('L')
        ? 1
        : -1
      : undefined
  const side = sideOf(from) ?? sideOf(to) ?? 1
  const point = (target: Target, { bones }: Solved3d): Vec3 => {
    if ('bone' in target) {
      const bone = bones[swapped(target.bone, mirror) as Bone3d]
      const local: Vec3 =
        view === 'side'
          ? [0, -target.y, target.x]
          : [target.x * (mirror ? -1 : 1), -target.y, 0]
      return add(bone.position, rotate(local, bone.rotation))
    }
    const [x, y] = target
    return view === 'side'
      ? [side * 16, height(y), ahead(x)]
      : [ahead(x) * (mirror ? -1 : 1), height(y), ANCHOR]
  }
  const strap = inked(
    new BoxGeometry(2.4, 1, 6),
    new BoxGeometry(2.4 + LINE * 2, 1, 6 + LINE * 2),
    ELASTIC,
  )
  const [a, b, along] = [new Vector3(), new Vector3(), new Vector3()]
  const up = new Vector3(0, 1, 0)
  const turn = new Quaternion()
  let rest = 0
  const prop = finish('band', [strap], ({ solved }) => {
    a.set(...point(from, solved))
    b.set(...point(to, solved))
    along.subVectors(b, a)
    const length = Math.max(1, along.length())
    rest ||= length
    // Cuanto más se estira, más fina.
    const thin = Math.min(1.2, Math.max(0.55, Math.sqrt(rest / length)))
    prop.object.position.addVectors(a, b).multiplyScalar(0.5)
    prop.object.quaternion.copy(
      turn.setFromUnitVectors(up, along.divideScalar(length)),
    )
    strap.scale.set(thin, length, thin)
  })
  return prop
}

/** Objeto de un ejercicio, colocado donde lo pone el dibujo. */
export function createProp(prop: SceneProp, setting: Setting): Prop3d {
  switch (prop.kind) {
    case 'wall':
      return wall(prop)
    case 'box':
      return box(prop, setting)
    case 'chair':
      return chair(prop, setting)
    case 'bar':
      return bar(prop)
    case 'ball':
      return ball(prop, setting)
    case 'band':
      return band(prop, setting)
    case 'dumbbell':
    case 'kettlebell':
      return weight(prop, setting)
  }
}
