import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle } from '@capacitor/haptics'

/**
 * Vibración: usa háptica nativa en Android/iOS y `navigator.vibrate` en web.
 */
export function vibrate(pattern: number | number[] = 30): void {
  if (Capacitor.isNativePlatform()) {
    void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined)
    return
  }
  if (typeof navigator === 'undefined') return
  if (typeof navigator.vibrate === 'function') {
    navigator.vibrate(pattern)
  }
}
