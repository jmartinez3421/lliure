import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'
import { useEffect } from 'react'

/**
 * Ajustes nativos al arrancar: oculta el splash, fija la barra de estado oscura
 * y gestiona el botón atrás de Android (recular o salir). En web no hace nada.
 */
export function NativeShell() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return

    void SplashScreen.hide().catch(() => undefined)
    void StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined)
    void StatusBar.setBackgroundColor({ color: '#0B1416' }).catch(
      () => undefined,
    )

    const listener = CapacitorApp.addListener('backButton', ({ canGoBack }) => {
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
