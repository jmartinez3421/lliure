import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'
import { useEffect } from 'react'
import { useAppTheme } from './theme'

/** Colores del chrome nativo, alineados con los tokens de `lliure-theme.css`. */
const STATUS_BAR_BACKGROUND = {
  dark: '#0D171A',
  light: '#F3F7F6',
} as const

/** Cierra el panel abierto, si lo hay, como haría la tecla Escape. */
function closeTopDialog(): boolean {
  const dialogs = document.querySelectorAll(
    '[role="dialog"], [role="alertdialog"]',
  )
  const top = dialogs[dialogs.length - 1]
  if (!top) return false
  const target = top.contains(document.activeElement)
    ? document.activeElement!
    : top
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
  )
  return true
}

/**
 * Ajustes nativos al arrancar: oculta el splash, ajusta la barra de estado al
 * tema resuelto y gestiona el botón atrás de Android (cerrar el panel
 * abierto, recular o salir). En web
 * no hace nada.
 */
export function NativeShell() {
  const { resolvedTheme } = useAppTheme()
  const isDark = resolvedTheme !== 'light'

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return

    void SplashScreen.hide().catch(() => undefined)
  }, [])

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return

    void StatusBar.setStyle({
      style: isDark ? Style.Dark : Style.Light,
    }).catch(() => undefined)
    void StatusBar.setBackgroundColor({
      color: isDark ? STATUS_BAR_BACKGROUND.dark : STATUS_BAR_BACKGROUND.light,
    }).catch(() => undefined)
  }, [isDark])

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return

    const listener = CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      if (closeTopDialog()) return
      if (canGoBack) {
        window.history.back()
      } else {
        void CapacitorApp.exitApp()
      }
    })

    return () => {
      void listener.then((handle) => handle.remove())
    }
  }, [])

  return null
}
