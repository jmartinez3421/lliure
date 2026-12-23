import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import { keepPhoto, photoFor } from '@/components/mascot3d/photos'
import manifest from '@/components/mascot3d/photos/manifest.json'
import { photoFingerprint } from '@/components/mascot3d/photo-fingerprint'
import meshInline from '@/components/mascot3d/floki.mesh?inline'

const bandana = { neck: 'red-bandana' }
const mine = 'data:image/webp;base64,mia'
const inlined = import.meta.glob<string>(
  '../components/mascot3d/photos/*.webp',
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
    expect(photoFor('floki-idle-rebel', { head: 'rebel-headband' })).toBe(plain)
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
    const plain = photoFor('floki-idle-rebel')
    const full = () => {
      throw new Error('lleno')
    }
    vi.stubGlobal('localStorage', { getItem: full, setItem: full })
    expect(() => keepPhoto('floki-idle-rebel', bandana, mine)).not.toThrow()
    expect(photoFor('floki-idle-rebel', bandana)).toBe(plain)
    vi.unstubAllGlobals()
  })
})
