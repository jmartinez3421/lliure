import { Capacitor } from '@capacitor/core'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setupPwa } from '@/infrastructure/pwa'

const register = vi.fn(() => Promise.resolve())
const persist = vi.fn(() => Promise.resolve(true))
const standalone = (matches: boolean) =>
  vi.stubGlobal('matchMedia', () => ({ matches }))

beforeEach(() => {
  vi.stubGlobal('navigator', {
    serviceWorker: { register },
    storage: { persist },
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  register.mockClear()
  persist.mockClear()
})

it('en una pestaña funciona sin conexión y no pide permisos', () => {
  standalone(false)
  setupPwa()
  expect(register).toHaveBeenCalledWith('/sw.js')
  expect(persist).not.toHaveBeenCalled()
})

it('instalada, pide conservar los datos', () => {
  standalone(true)
  setupPwa()
  expect(persist).toHaveBeenCalledOnce()
})

it('en nativo no hace nada', () => {
  standalone(true)
  vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true)
  setupPwa()
  expect(register).not.toHaveBeenCalled()
  expect(persist).not.toHaveBeenCalled()
})
