import {
  Mesh,
  Vector3,
  type BufferGeometry,
  type Object3D,
  type Sprite,
} from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAccessory } from '@/components/mascot3d/accessories'
import { drawnTriangles } from '@/components/mascot3d/mesh-format'
import { createFloki, type FlokiModel } from '@/components/mascot3d/model'
import { ARMORY } from '@/domain/gamification'
import { fakeCanvas2d, flokiMesh } from './floki-mesh'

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

const worn = (id: string): Object3D | undefined =>
  floki.root.getObjectByName(id)
const count = () => {
  let total = 0
  floki.root.traverse(() => (total += 1))
  return total
}
const triangles = (item: Object3D) => {
  let total = 0
  item.traverse((part) => {
    if (part instanceof Mesh)
      total += (part.geometry as BufferGeometry).index!.count / 3
  })
  return total
}

describe('accesorios en 3D', () => {
  it('todo lo que se puede llevar en el cuerpo tiene su modelo', () => {
    for (const { id, slot } of ARMORY) {
      const item = createAccessory(id)
      expect(item !== undefined).toBe(slot !== undefined && slot !== 'mat')
    }
    expect(createAccessory('no-existe')).toBeUndefined()
  })

  it('cada uno va en su sitio', () => {
    floki.wear({ neck: 'red-bandana', head: 'rebel-headband' })
    expect(worn('red-bandana')!.parent!.name).toBe('neck')
    expect(worn('rebel-headband')!.parent!.name).toBe('head')
  })

  it('cambiar de cinta a gafas quita y libera la cinta', () => {
    floki.wear({ head: 'rebel-headband' })
    const freed = vi.fn()
    worn('rebel-headband')!.traverse((part) => {
      if (part instanceof Mesh) part.geometry.addEventListener('dispose', freed)
    })
    floki.wear({ head: 'blizzard-goggles' })
    expect(worn('rebel-headband')).toBeUndefined()
    expect(worn('blizzard-goggles')).toBeDefined()
    expect(freed).toHaveBeenCalled()
  })

  it('ponerse lo mismo no crea nada, y quitárselo no deja restos', () => {
    const bare = count()
    const outfit = { neck: 'red-bandana', aura: 'aurora-aura' }
    floki.wear(outfit)
    const item = worn('red-bandana')
    floki.wear({ ...outfit })
    expect(worn('red-bandana')).toBe(item)
    floki.wear({})
    expect(count()).toBe(bare)
  })

  it('un accesorio desconocido no rompe nada', () => {
    expect(() => floki.wear({ head: 'sombrero-raro' })).not.toThrow()
  })

  it('el aura queda detrás de Floki, se mire desde donde se mire', () => {
    floki.wear({ aura: 'aurora-aura' })
    for (const x of [-600, 600]) {
      const eye = new Vector3(x, 200, 300)
      floki.lookFrom(eye)
      const aura = worn('aurora-aura')!.getWorldPosition(new Vector3())
      const body = floki.root
        .getObjectByName('chest')!
        .getWorldPosition(new Vector3())
      expect(aura.distanceTo(eye)).toBeGreaterThan(body.distanceTo(eye) + 80)
    }
  })

  it('las gafas son de nieve: una sola lente', () => {
    const lenses: Object3D[] = []
    createAccessory('blizzard-goggles')!.traverse((part) => {
      if (part.name === 'lens') lenses.push(part)
    })
    expect(lenses).toHaveLength(1)
  })

  it('la cinta ninja lleva su placa en la frente', () => {
    const plate = createAccessory('rebel-headband')!.getObjectByName('plate')!
    const at = plate.getWorldPosition(new Vector3())
    // Delante del cráneo y por encima de las cejas.
    expect(at.z).toBeGreaterThan(20)
    expect(at.y).toBeGreaterThan(62)
  })

  it('el ki arde: cambia con el tiempo y crece con la postura', () => {
    floki.wear({ aura: 'aurora-aura' })
    const eye = new Vector3(0, 200, 700)
    const flame = () => worn('aurora-aura')!.children[0] as Sprite
    floki.lookFrom(eye, 0)
    const first = flame().material.map
    floki.lookFrom(eye, 100)
    expect(flame().material.map).not.toBe(first)
    const seated = flame().scale.y
    floki.root.getObjectByName('pelvis')!.position.y += 100
    floki.root.updateMatrixWorld(true)
    floki.lookFrom(eye, 100)
    expect(flame().scale.y).toBeGreaterThan(seated + 80)
  })

  it('vestido del todo sigue dentro del presupuesto', () => {
    // En cada hueco solo cabe uno: cuenta el más pesado.
    const heaviest = new Map<string, number>()
    for (const { id, slot } of ARMORY) {
      const item = createAccessory(id)
      if (!item || !slot) continue
      heaviest.set(slot, Math.max(heaviest.get(slot) ?? 0, triangles(item)))
    }
    const extra = [...heaviest.values()].reduce((sum, count) => sum + count, 0)
    expect(drawnTriangles(flokiMesh, 'full') + extra).toBeLessThan(150_000)
  })
})
