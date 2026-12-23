import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import { keepPhoto, photoFor } from '@/components/mascot3d/photos'
import manifest from '@/components/mascot3d/photos/manifest.json'
import { photoFingerprint } from '@/components/mascot3d/photo-fingerprint'
import photosSource from '@/components/mascot3d/photos?raw'
import { ARMORY } from '@/domain/gamification'
import meshInline from '@/components/mascot3d/floki.mesh?inline'

const bandana = { neck: 'red-bandana' }
const mine = 'data:image/webp;base64,mia'
const inlined = import.meta.glob<string>(
  '../components/mascot3d/photos/**/*.webp',
  { query: '?inline', import: 'default', eager: true },
)

describe('fotos de Floki', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('hay una por animación y ninguna pasa de 30 kB', () => {
    for (const { id } of WOLF_CLIPS) {
      expect(photoFor(id)).toBeTruthy()
      const data = inlined[`../components/mascot3d/photos/${id}.webp`]!
      expect(data).toMatch(/^data:image\/webp/)
      expect((data.length * 3) / 4).toBeLessThan(30_000)
    }
  })

  it('están hechas con el modelo de ahora', () => {
    // Si falla: `/dev/floki-3d` → «Generar fotos».
    expect(manifest.fingerprint).toBe(photoFingerprint(meshInline))
  })

  it('la guardada solo vale con la misma ropa', () => {
    const plain = photoFor('floki-idle-rebel')
    keepPhoto('floki-idle-rebel', bandana, mine)
    expect(photoFor('floki-idle-rebel', bandana)).toBe(mine)
    expect(photoFor('floki-idle-rebel')).toBe(plain)
    expect(photoFor('floki-idle-rebel', { head: 'rebel-headband' })).not.toBe(
      mine,
    )
  })

  it('una foto con el aspecto antiguo ya no vale', () => {
    keepPhoto('floki-idle-rebel', bandana, mine)
    const key = localStorage.key(0)!
    const saved = JSON.parse(localStorage.getItem(key)!) as object
    localStorage.setItem(key, JSON.stringify({ ...saved, look: 1 }))
    expect(photoFor('floki-idle-rebel', bandana)).not.toBe(mine)
  })

  it('al cambiar de ropa sustituye a la anterior', () => {
    keepPhoto('floki-idle-rebel', bandana, 'data:image/webp;base64,vieja')
    keepPhoto('floki-idle-rebel', { head: 'rebel-headband' }, mine)
    expect(photoFor('floki-idle-rebel', bandana)).not.toContain('vieja')
    expect(localStorage).toHaveLength(1)
  })

  it('sin almacenamiento usa la de fábrica', () => {
    const factory = photoFor('floki-idle-rebel', bandana)
    const full = () => {
      throw new Error('lleno')
    }
    vi.stubGlobal('localStorage', { getItem: full, setItem: full })
    expect(() => keepPhoto('floki-idle-rebel', bandana, mine)).not.toThrow()
    expect(photoFor('floki-idle-rebel', bandana)).toBe(factory)
    vi.unstubAllGlobals()
  })

  it.each(
    ARMORY.filter((item) => item.slot).map((item) => [item.id, item.slot!]),
  )('sin foto propia, con %s puesto se ve uno que lo lleva', (id, slot) => {
    const plain = photoFor('floki-idle-rebel')
    const worn = photoFor('floki-idle-rebel', { [slot]: id })
    expect(worn).toBeTruthy()
    expect(worn).not.toBe(plain)
    const data = inlined[`../components/mascot3d/photos/worn/${id}.webp`]!
    expect((data.length * 3) / 4).toBeLessThan(30_000)
  })
  it('con varios puestos manda el que se está probando', () => {
    const outfit = { neck: 'red-bandana', mat: 'golden-mat' }
    const only = (slot: string, id: string) =>
      photoFor('floki-idle-rebel', { [slot]: id })
    expect(photoFor('floki-idle-rebel', outfit, 'golden-mat')).toBe(
      only('mat', 'golden-mat'),
    )
    expect(photoFor('floki-idle-rebel', outfit, 'red-bandana')).toBe(
      only('neck', 'red-bandana'),
    )
  })
  it('las fotos no esperan a nada al cargarse', () => {
    // Un WebView antiguo no entiende `await` fuera de una función.
    expect(photosSource).not.toMatch(/^[^\n]*\bawait import/m)
  })
})
