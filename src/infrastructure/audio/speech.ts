import type { SupportedLocale } from '@/domain/shared/locales'

const VOICE: Record<SupportedLocale, string> = {
  es: 'es-ES',
  ca: 'ca-ES',
  en: 'en-US',
}

function synthesis(): SpeechSynthesis | undefined {
  return (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis
}

/** El WebView de Android no trae voz: la opción se oculta donde no existe. */
export function isSpeechSupported(): boolean {
  return Boolean(synthesis())
}

/** Lee una frase con la voz del sistema; corta la anterior. */
export function speak(text: string, locale: SupportedLocale): void {
  const voice = synthesis()
  if (!voice) return
  voice.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = VOICE[locale]
  utterance.rate = 0.9
  voice.speak(utterance)
}

export function stopSpeaking(): void {
  synthesis()?.cancel()
}
