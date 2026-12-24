import { Box3, Mesh, Vector3, type BufferGeometry, type Object3D } from 'three'
import { describe, expect, it, vi } from 'vitest'
import { drawnTriangles } from '@/components/mascot3d/mesh-format'
import { createProp, type Prop3d } from '@/components/mascot3d/props'
import { exerciseClips } from '@/content/animations'
import { standing } from '@/content/animations/depth-presets'
import { sampleDepth } from '@/domain/mascot/depth'
import { mirrorPose3d, solvePose3d } from '@/domain/mascot/pose3d'
import type { SceneProp, WolfAnimationClip } from '@/domain/mascot/types'
import { flokiMesh } from './floki-mesh'

const eye = new Vector3(-700, 200, 0)
const find = (id: string) => exerciseClips.find((clip) => clip.id === id)!
/** El objeto `index` de un ejercicio, colocado en un momento del ciclo. */
function setUp(
  clip: WolfAnimationClip,
  { at = 0, mirror = false, index = 0, from = eye } = {},
) {
  const sample = sampleDepth({ ...clip, depth: clip.depth ?? standing() }, at)!
  const pose = mirror ? mirrorPose3d(sample.pose) : sample.pose
  const solved = solvePose3d(pose)
  const prop = createProp(clip.scene![index]!, { view: clip.view, mirror })
  prop.update({ solved, pose, eye: from })
  prop.object.updateMatrixWorld(true)
  return { prop, solved, box: new Box3().setFromObject(prop.object) }
}
const meshes = (item: Object3D) => {
  const found: Mesh[] = []
  item.traverse((part) => {
    if (part instanceof Mesh) found.push(part)
  })
  return found
}
const triangles = ({ object }: Prop3d) =>
  meshes(object).reduce(
    (sum, { geometry }) => sum + (geometry as BufferGeometry).index!.count / 3,
    0,
  )

describe('objetos en 3D', () => {
  it('todos los del catálogo tienen modelo', () => {
    const kinds = new Set<SceneProp['kind']>()
    for (const clip of exerciseClips)
      clip.scene?.forEach((item) => {
        kinds.add(item.kind)
        const prop = createProp(item, { view: clip.view, mirror: false })
        expect(meshes(prop.object).length).toBeGreaterThan(0)
      })
    expect(kinds.size).toBe(8)
  })

  it.each([
    ['step-down-slow', 28],
    ['chin-tuck', 138],
    ['couch-stretch', 200],
  ])('%s: apoya en el suelo y tiene su altura', (id, height) => {
    const { box } = setUp(find(id))
    expect(box.min.y).toBeGreaterThan(-3)
    expect(box.min.y).toBeLessThan(2)
    expect(box.max.y).toBeGreaterThanOrEqual(height - 4)
  })

  it('la pared está donde la pone el dibujo, a cada lado', () => {
    // De frente a Floki: empieza en x = 290.
    expect(setUp(find('knee-to-wall')).box.min.z).toBeCloseTo(90, -1)
    // A su espalda: acaba en x = 112.
    expect(setUp(find('couch-stretch')).box.max.z).toBeCloseTo(-88, -1)
  })

  it.each([
    ['knee-to-wall', 600],
    ['wall-angel', -600],
  ])('%s: la pared se vuelve cristal con la cámara detrás', (id, behind) => {
    const opacity = (z: number) => {
      const { prop } = setUp(find(id), { from: new Vector3(-300, 200, z) })
      const { material } = prop.object.getObjectByName('wall') as Mesh
      return (material as { opacity: number }).opacity
    }
    expect(opacity(0)).toBe(1)
    expect(opacity(behind)).toBeLessThan(0.3)
  })

  it('el peso va en su mano y en espejo cambia a la otra', () => {
    const carry = find('bottoms-up-carry')
    for (const at of [0, 0.4]) {
      const { box, solved } = setUp(carry, { at })
      const hand = new Vector3(...solved.bones.pawR.position)
      expect(box.distanceToPoint(hand)).toBeLessThan(12)
      const other = setUp(carry, { at, mirror: true })
      const left = new Vector3(...other.solved.bones.pawL.position)
      expect(other.box.distanceToPoint(left)).toBeLessThan(12)
      expect(other.box.min.x).toBeGreaterThan(0)
    }
  })

  it('la banda no se despega de sus dos extremos', () => {
    const knee = find('terminal-knee-extension')
    for (const at of [0, 0.2, 0.4, 0.6, 0.8]) {
      const { box, solved } = setUp(knee, { at, index: 1 })
      // Anclada a la pared (x = 330) y a la espinilla.
      expect(box.max.z).toBeCloseTo(130, -1)
      const shin = solved.bones.shinR.position
      expect(box.min.z).toBeLessThan(shin[2] + 2)
      expect(box.distanceToPoint(new Vector3(...shin))).toBeLessThan(12)
    }
  })

  it('la goma de los dedos se estira al abrir la mano', () => {
    const fingers = find('finger-extension-band')
    const widths = [0, 0.25, 0.5, 0.75].map((at) => {
      const { box } = setUp(fingers, { at })
      return box.getSize(new Vector3()).length()
    })
    expect(Math.max(...widths) / Math.min(...widths)).toBeGreaterThan(1.15)
  })

  it('libera sus geometrías', () => {
    const { prop } = setUp(find('chin-tuck'))
    const freed = vi.fn()
    const all = meshes(prop.object)
    const geometries = new Set(all.map(({ geometry }) => geometry))
    for (const geometry of geometries)
      (geometry as BufferGeometry).addEventListener('dispose', freed)
    prop.dispose()
    expect(freed).toHaveBeenCalledTimes(geometries.size)
  })

  it('ningún ejercicio pasa del presupuesto con sus objetos', () => {
    const base = drawnTriangles(flokiMesh, 'full')
    for (const clip of exerciseClips) {
      const extra = (clip.scene ?? []).reduce(
        (sum, item) =>
          sum + triangles(createProp(item, { view: clip.view, mirror: false })),
        0,
      )
      expect(base + extra).toBeLessThan(147_000)
    }
  })

  it.each(['band-external-rotation', 'pallof-press-hold'])(
    '%s: la banda pasa por delante del cuerpo',
    (id) => {
      const clip = find(id)
      for (const at of [0, 0.25, 0.5, 0.75]) {
        const { prop, solved } = setUp(clip, { at })
        prop.object.updateMatrixWorld(true)
        const strap = new Vector3()
        const { chest, spine } = solved.bones
        // La banda, muestreada a lo largo.
        for (let t = -0.5; t <= 0.5; t += 0.05) {
          prop.object.children[0]!.localToWorld(strap.set(0, t, 0))
          const [cx, , cz] =
            strap.y > chest.position[1] ? chest.position : spine.position
          const inside = Math.hypot((strap.x - cx) / 27, (strap.z - cz) / 24)
          expect(inside).toBeGreaterThan(1)
        }
      }
    },
  )

  it('la pelota que se aprieta va entre las rodillas', () => {
    const clip = find('adductor-squeeze-isometric')
    for (const at of [0, 0.5]) {
      const { box, solved } = setUp(clip, { at, index: 1 })
      const { shinL, shinR } = solved.bones
      const middle = shinL.position.map((n, i) => (n + shinR.position[i]!) / 2)
      const center = box.getCenter(new Vector3())
      expect(center.distanceTo(new Vector3(...middle))).toBeLessThan(3)
    }
  })

  it.each(['copenhagen-plank-short-lever', 'copenhagen-adduction-long-lever'])(
    '%s: el banco está bajo la pierna de arriba a los dos lados',
    (id) => {
      const clip = find(id)
      const right = setUp(clip, { at: 0.5 })
      expect(right.box.min.x).toBeGreaterThan(0)
      const left = setUp(clip, { at: 0.5, mirror: true })
      expect(left.box.max.x).toBeLessThan(0)
      // La pierna descansa encima, no dentro.
      const foot = left.solved.bones.footR.position
      expect(foot[1]).toBeGreaterThan(left.box.max.y + 4)
    },
  )

  it('en la eversión, la banda tira del pie hacia dentro, a los dos lados', () => {
    const clip = find('ankle-eversion-isometric')
    for (const mirror of [false, true]) {
      const { box, solved } = setUp(clip, { index: 1, at: 0.5, mirror })
      const working = solved.bones[mirror ? 'footL' : 'footR'].position[0]
      const pull = box.getCenter(new Vector3()).x - working
      // Hacia el centro del cuerpo: al contrario de como empuja.
      expect(Math.sign(pull)).toBe(-Math.sign(working))
      expect(box.max.x - box.min.x).toBeGreaterThan(20)
    }
  })
})
