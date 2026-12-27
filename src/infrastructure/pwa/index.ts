import { Capacitor } from '@capacitor/core'

/**
 * Prepara la versión web instalable: funciona sin conexión y, ya instalada,
 * pide al navegador que no borre los datos. En nativo no hace nada: la app ya
 * lleva sus archivos dentro.
 */
export function setupPwa(): void {
  if (Capacitor.isNativePlatform()) return
  if ('serviceWorker' in navigator) {
    void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  }
  // Solo instalada: en una pestaña, algunos navegadores preguntarían.
  if (window.matchMedia('(display-mode: standalone)').matches) {
    void navigator.storage?.persist?.().catch(() => undefined)
  }
}
