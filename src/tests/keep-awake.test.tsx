import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  keepAwake: vi.fn(() => Promise.resolve()),
  allowSleep: vi.fn(() => Promise.resolve()),
}))

vi.mock('@capacitor-community/keep-awake', () => ({
  KeepAwake: {
    keepAwake: mocks.keepAwake,
    allowSleep: mocks.allowSleep,
  },
}))

import { useKeepAwake } from '@/features/player/useKeepAwake'

afterEach(() => {
  mocks.keepAwake.mockClear()
  mocks.allowSleep.mockClear()
})

describe('useKeepAwake', () => {
  it('mantiene la pantalla encendida mientras hay sesión y la libera al parar', () => {
    const { rerender, unmount } = renderHook(
      ({ active }: { active: boolean }) => useKeepAwake(active),
      { initialProps: { active: true } },
    )
    expect(mocks.keepAwake).toHaveBeenCalledTimes(1)
    expect(mocks.allowSleep).not.toHaveBeenCalled()

    rerender({ active: false })
    expect(mocks.allowSleep).toHaveBeenCalledTimes(1)

    rerender({ active: true })
    expect(mocks.keepAwake).toHaveBeenCalledTimes(2)

    unmount()
    expect(mocks.allowSleep).toHaveBeenCalledTimes(2)
  })

  it('no pide el bloqueo si no hay sesión activa', () => {
    const { unmount } = renderHook(
      ({ active }: { active: boolean }) => useKeepAwake(active),
      { initialProps: { active: false } },
    )
    expect(mocks.keepAwake).not.toHaveBeenCalled()
    unmount()
    expect(mocks.allowSleep).not.toHaveBeenCalled()
  })
})
