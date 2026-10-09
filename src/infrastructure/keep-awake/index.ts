import { KeepAwake } from '@capacitor-community/keep-awake'

/**
 * Mantiene la pantalla encendida (evita que se apague a medio entreno).
 *
 * Usa `@capacitor-community/keep-awake`: en Android/iOS aplica
 * `FLAG_KEEP_SCREEN_ON` sobre la ventana y en web usa la Screen Wake Lock API.
 * Best-effort: si el plugin no está soportado (p. ej. navegador antiguo) no
 * lanza.
 */
export function keepScreenOn(): void {
  void KeepAwake.keepAwake().catch(() => undefined)
}

/**
 * Permite que la pantalla vuelva a apagarse. Best-effort: nunca lanza.
 */
export function allowScreenOff(): void {
  void KeepAwake.allowSleep().catch(() => undefined)
}
