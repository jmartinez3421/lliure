import { describe, expect, it } from 'vitest'
import { activeNavId } from '@/app/layout/nav-items'

describe('activeNavId', () => {
  it.each([
    ['/', 'path'],
    ['/wellness', 'calm'],
    ['/explore', 'explore'],
    ['/routines/morning-brief', 'explore'],
    ['/exercises/new', 'explore'],
    ['/den', 'den'],
    ['/progress', 'den'],
    ['/settings/profile', 'den'],
    ['/data', 'den'],
  ])('activa el destino de %s', (path, id) => {
    expect(activeNavId(path)).toBe(id)
  })

  it('no activa nada en rutas desconocidas ni en prefijos parciales', () => {
    expect(activeNavId('/nada')).toBeUndefined()
    expect(activeNavId('/dentista')).toBeUndefined()
  })
})
