import {
  Mesh,
  Vector3,
  type BufferGeometry,
  type MeshBasicMaterial,
  type Object3D,
} from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFloki, type FlokiModel } from '@/components/mascot3d/model'
import { createProp } from '@/components/mascot3d/props'
import { exerciseClips } from '@/content/animations'
import { sampleDepth } from '@/domain/mascot/depth'
import { solvePose3d } from '@/domain/mascot/pose3d'
import { WOLF_EXPRESSIONS } from '@/domain/mascot/types'
import { fakeCanvas2d, flokiMesh } from './floki-mesh'

const pose = (id: string, at = 0) =>
  sampleDepth(
    exerciseClips.find((clip) => clip.id === id)!,
    at,
  )!.pose
const life = { sway: 0, tailSide: 1 } as const

let floki: FlokiModel
beforeEach(() => {
  vi.stubGlobal('Path2D', class {})
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() =>
    fakeCanvas2d()) as never)
  floki = createFloki(flokiMesh)
})
afterEach(() => {
  floki.dispose()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const named = (name: string): Object3D => floki.root.getObjectByName(name)!
const meshes = () => {
  const found: Mesh[] = []
  floki.root.traverse((item) => {
    if (item instanceof Mesh) found.push(item)
  })
  return found
}

describe('Floki en three', () => {
  it('coloca cada hueso donde dice la cinemática', () => {
    const ninety = pose('hip-90-90-switch')
    const solved = solvePose3d(ninety)
    floki.apply(solved, ninety, life)
    for (const bone of ['footL', 'pawR', 'shinR', 'head'] as const) {
      const at = named(bone).getWorldPosition(new Vector3())
      expect(
        at.distanceTo(new Vector3(...solved.bones[bone].position)),
      ).toBeLessThan(0.01)
    }
  })

  it('el nivel ligero quita sombra y triángulos', () => {
    const count = () =>
      meshes().reduce(
        (sum, { geometry }) => sum + (geometry as BufferGeometry).index!.count,
        0,
      )
    const full = count()
    expect(meshes().some((mesh) => mesh.castShadow)).toBe(true)
    floki.setLevel('light')
    expect(meshes().some((mesh) => mesh.castShadow)).toBe(false)
    expect(count()).toBeLessThan(full * 0.65)
  })

  it('al esforzarse enseña los dientes; si no, sonríe de lado', () => {
    floki.setFace('effort', 0)
    expect([named('teeth').visible, named('smirk').visible]).toEqual([
      true,
      false,
    ])
    floki.setFace('focused', 0)
    expect([named('teeth').visible, named('smirk').visible]).toEqual([
      false,
      true,
    ])
  })

  it('solo aúlla con la lengua fuera', () => {
    const shown = () =>
      ['howl', 'tongue', 'smirk', 'teeth'].filter((name) => {
        let item: Object3D | null = named(name)
        while (item && item !== floki.root) {
          if (!item.visible) return false
          item = item.parent
        }
        return true
      })
    floki.setFace('howl-happy', 0)
    expect(shown()).toEqual(['howl', 'tongue'])
    for (const expression of WOLF_EXPRESSIONS) {
      if (expression === 'howl-happy') continue
      floki.setFace(expression, 0)
      expect(shown()).toEqual([expression === 'effort' ? 'teeth' : 'smirk'])
    }
  })

  it('cada expresión tiene su mirada', () => {
    const looks = WOLF_EXPRESSIONS.map((expression) => {
      floki.setFace(expression, 0)
      return (named('eye-1') as Mesh<BufferGeometry, MeshBasicMaterial>)
        .material.map
    })
    expect(new Set(looks).size).toBe(WOLF_EXPRESSIONS.length)
  })

  it('boca arriba aparta la cola al lado que se le pide', () => {
    const bridge = pose('glute-bridge-march')
    const tip = (tailSide: 1 | -1) => {
      floki.apply(solvePose3d(bridge), bridge, { ...life, tailSide })
      return named('tail').localToWorld(new Vector3(0, 0, -50)).x
    }
    expect(tip(1)).toBeGreaterThan(25)
    expect(tip(-1)).toBeLessThan(-25)
  })

  it('levanta los dedos del pie sin mover el talón y cierra el puño', () => {
    const base = pose('assisted-deep-squat-hold')
    const tip = () => named('toesL').localToWorld(new Vector3(0, 0, 9))
    const heel = () => named('footL').localToWorld(new Vector3(0, -8, -6))
    const fingers = () => named('fingersR').scale.y
    const wear = (toes: number, grip: number) => {
      const next = {
        ...base,
        toes: { L: toes, R: 0 },
        grip: { L: 0, R: grip },
      }
      floki.apply(solvePose3d(next), next, life)
      return { tip: tip(), heel: heel(), fingers: fingers() }
    }
    const flat = wear(0, 0)
    const up = wear(60, 1)
    expect(up.tip.y - flat.tip.y).toBeGreaterThan(6)
    expect(up.heel.distanceTo(flat.heel)).toBeLessThan(0.01)
    expect(up.fingers).toBeLessThan(flat.fingers * 0.7)
    expect(wear(0, -1).fingers).toBeGreaterThan(flat.fingers)
  })

  it('al terminar libera todas las geometrías', () => {
    const geometries = new Set(
      meshes().map((mesh) => mesh.geometry as BufferGeometry),
    )
    let freed = 0
    for (const geometry of geometries)
      geometry.addEventListener('dispose', () => (freed += 1))
    floki.dispose()
    expect(freed).toBe(geometries.size)
  })
})

describe('objetos', () => {
  it('un apoyo se levanta desde el suelo, donde lo pone el dibujo', () => {
    const post = createProp({ kind: 'box', x: 278, y: 130, w: 18, h: 232 })!
    post.updateMatrixWorld(true)
    const mesh = post.getObjectByName('box') as Mesh
    mesh.geometry.computeBoundingBox()
    const box = mesh.geometry
      .boundingBox!.clone()
      .applyMatrix4(mesh.matrixWorld)
    expect(box.min.y).toBeCloseTo(0)
    expect(box.max.y).toBeCloseTo(232)
    expect(box.min.z).toBeCloseTo(78)
    // Un poste no tapa a Floki; un banco es más ancho.
    expect(box.max.x - box.min.x).toBeLessThan(40)
  })

  it('lo que aún no se sabe dibujar no se inventa', () => {
    expect(createProp({ kind: 'bar', y: 40 })).toBeUndefined()
  })
})
