/**
 * Vibración best-effort. En Android/iOS se puede sustituir por
 * `@capacitor/haptics` detrás de esta misma función en una fase posterior.
 */
export function vibrate(pattern: number | number[] = 30): void {
  if (typeof navigator === 'undefined') return
  if (typeof navigator.vibrate === 'function') {
    navigator.vibrate(pattern)
  }
}
