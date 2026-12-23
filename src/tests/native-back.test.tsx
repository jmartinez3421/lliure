import { Button, Modal } from '@heroui/react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NativeShell } from '@/app/providers/NativeShell'
import { ThemeContext } from '@/app/providers/theme'

const native = vi.hoisted(() => ({
  back: undefined as undefined | ((event: { canGoBack: boolean }) => void),
  exitApp: vi.fn(() => Promise.resolve()),
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true },
}))
vi.mock('@capacitor/splash-screen', () => ({
  SplashScreen: { hide: () => Promise.resolve() },
}))
vi.mock('@capacitor/status-bar', () => ({
  StatusBar: {
    setStyle: () => Promise.resolve(),
    setBackgroundColor: () => Promise.resolve(),
  },
  Style: { Dark: 'DARK', Light: 'LIGHT' },
}))
vi.mock('@capacitor/app', () => ({
  App: {
    addListener: (
      _: string,
      listener: (event: { canGoBack: boolean }) => void,
    ) => {
      native.back = listener
      return Promise.resolve({ remove: () => undefined })
    },
    exitApp: native.exitApp,
  },
}))

const Shell = () => (
  <ThemeContext.Provider
    value={{
      theme: 'light',
      resolvedTheme: 'light',
      setTheme: () => undefined,
    }}
  >
    <NativeShell />
  </ThemeContext.Provider>
)

describe('botón atrás de Android', () => {
  const goBack = vi.spyOn(window.history, 'back')
  beforeEach(() => {
    goBack.mockReset()
    native.exitApp.mockClear()
  })

  it('con un panel abierto lo cierra y no cambia de pantalla', async () => {
    render(
      <>
        <Shell />
        <Modal>
          <Button>Abrir</Button>
          <Modal.Backdrop>
            <Modal.Container>
              <Modal.Dialog aria-label="Ajustes de hoy">Contenido</Modal.Dialog>
            </Modal.Container>
          </Modal.Backdrop>
        </Modal>
      </>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    await screen.findByRole('dialog')
    act(() => native.back!({ canGoBack: true }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(goBack).not.toHaveBeenCalled()
    expect(native.exitApp).not.toHaveBeenCalled()
  })

  it('sin paneles vuelve atrás o sale de la app', () => {
    render(<Shell />)
    native.back!({ canGoBack: true })
    expect(goBack).toHaveBeenCalledOnce()
    native.back!({ canGoBack: false })
    expect(native.exitApp).toHaveBeenCalledOnce()
  })
})
