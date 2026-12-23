import { Mesh, Vector3, type BufferGeometry, type Object3D } from 'three'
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

  it('vestido del todo sigue dentro del presupuesto', () => {
    const extra = ARMORY.filter(({ slot }) => slot && slot !== 'mat').reduce(
      (sum, { id }) => sum + triangles(createAccessory(id)!),
      0,
    )
    expect(drawnTriangles(flokiMesh, 'full') + extra).toBeLessThan(150_000)
  })
})
