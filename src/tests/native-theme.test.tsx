import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NativeShell } from '@/app/providers/NativeShell'
import { ThemeContext } from '@/app/providers/theme'

const setStyle = vi.fn<(options: { style: string }) => Promise<void>>(() =>
  Promise.resolve(),
)
const setBackgroundColor = vi.fn<(options: { color: string }) => Promise<void>>(
  () => Promise.resolve(),
)
const isNativePlatform = vi.fn(() => true)

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => isNativePlatform(),
  },
}))
vi.mock('@capacitor/splash-screen', () => ({
  SplashScreen: { hide: () => Promise.resolve() },
}))
vi.mock('@capacitor/status-bar', () => ({
  StatusBar: {
    setStyle: (options: { style: string }) => setStyle(options),
    setBackgroundColor: (options: { color: string }) =>
      setBackgroundColor(options),
  },
  Style: { Dark: 'DARK', Light: 'LIGHT' },
}))
vi.mock('@capacitor/app', () => ({
  App: { addListener: () => Promise.resolve({ remove: () => undefined }) },
}))

function renderNativeShell(resolvedTheme: 'light' | 'dark') {
  return render(
    <ThemeContext.Provider
      value={{
        theme: resolvedTheme,
        resolvedTheme,
        setTheme: () => undefined,
      }}
    >
      <NativeShell />
    </ThemeContext.Provider>,
  )
}

describe('NativeShell status bar', () => {
  beforeEach(() => {
    setStyle.mockClear()
    setBackgroundColor.mockClear()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('follows the light theme', () => {
    renderNativeShell('light')
    expect(setStyle).toHaveBeenCalledWith({ style: 'LIGHT' })
    expect(setBackgroundColor).toHaveBeenCalledWith({ color: '#F5F6F5' })
  })

  it('follows the dark theme', () => {
    renderNativeShell('dark')
    expect(setStyle).toHaveBeenCalledWith({ style: 'DARK' })
    expect(setBackgroundColor).toHaveBeenCalledWith({ color: '#0C1315' })
  })

  it('does nothing outside a native platform', () => {
    isNativePlatform.mockReturnValue(false)
    renderNativeShell('light')
    expect(setStyle).not.toHaveBeenCalled()
    isNativePlatform.mockReturnValue(true)
  })
})
