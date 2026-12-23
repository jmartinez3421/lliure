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

  const eye = new Vector3(0, 200, 700)
  /** Línea central del halo, de una punta a la otra. */
  const ribbon = (now = 0) => {
    floki.lookFrom(eye, now)
    const { geometry } = floki.root.getObjectByName('halo') as Mesh
    const edge = geometry.getAttribute('position')
    return Array.from({ length: edge.count / 2 }, (_, i) =>
      new Vector3()
        .fromBufferAttribute(edge, i * 2)
        .add(new Vector3().fromBufferAttribute(edge, i * 2 + 1))
        .multiplyScalar(0.5),
    )
  }
  const at = (name: string, y = 0) =>
    floki.root.getObjectByName(name)!.localToWorld(new Vector3(0, y, 0))

  it('el halo se cierra por encima de la cabeza', () => {
    floki.wear({ aura: 'aurora-aura' })
    const line = ribbon()
    const top = line.reduce((a, b) => (a.y > b.y ? a : b))
    // Por encima de las orejas y por detrás.
    expect(top.y).toBeGreaterThan(at('head', 98).y)
    expect(top.z).toBeLessThan(at('head').z - 20)
    // De una pieza: ningún hueco en el arco.
    const gaps = line.slice(1).map((point, i) => point.distanceTo(line[i]!))
    expect(Math.max(...gaps)).toBeLessThan(10)
  })

  it('las puntas caen por delante de los hombros', () => {
    floki.wear({ aura: 'aurora-aura' })
    const line = ribbon()
    for (const tip of [line[0]!, line.at(-1)!]) {
      expect(tip.y).toBeLessThan(at('chest', 31).y)
      expect(tip.z).toBeGreaterThan(at('chest').z + 10)
    }
    expect([line[0]!.x, line.at(-1)!.x].map(Math.sign)).toEqual([-1, 1])
  })

  it('el halo flota y va con el cuerpo', () => {
    floki.wear({ aura: 'aurora-aura' })
    const before = ribbon(0)
    const after = ribbon(400)
    const moved = before.map((point, i) => point.distanceTo(after[i]!))
    expect(Math.max(...moved)).toBeGreaterThan(1)
    expect(Math.max(...moved)).toBeLessThan(15)
    floki.root.getObjectByName('pelvis')!.position.y += 50
    floki.root.updateMatrixWorld(true)
    expect(ribbon(0)[60]!.y - before[60]!.y).toBeCloseTo(50, 0)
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
