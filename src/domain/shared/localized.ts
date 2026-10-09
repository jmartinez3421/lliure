import type { SupportedLocale } from './locales'

/**
 * Texto con una versión por idioma. El contenido exige las tres lenguas (el
 * validador de contenido lo comprueba); `localize` cae a `es` como red de
 * seguridad.
 */
export type LocalizedText = {
  es: string
  ca?: string
  en?: string
}

export type LocalizedList = {
  es: string[]
  ca?: string[]
  en?: string[]
}

export function localize(text: LocalizedText, locale: SupportedLocale): string {
  return text[locale] ?? text.es
}

export function localizeList(
  list: LocalizedList,
  locale: SupportedLocale,
): string[] {
  return list[locale] ?? list.es
}
