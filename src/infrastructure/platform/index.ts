import { Capacitor } from '@capacitor/core'

export type AppPlatform = 'web' | 'android' | 'ios'

/** Plataforma en tiempo de ejecución. Útil para adaptadores sustituibles. */
export function getPlatform(): AppPlatform {
  const platform = Capacitor.getPlatform()
  if (platform === 'android' || platform === 'ios') return platform
  return 'web'
}

export function isNativePlatform(): boolean {
  return getPlatform() !== 'web'
}
