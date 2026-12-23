import i18n, { type BackendModule, type ResourceKey } from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'
import { es } from './locales/es'

export const supportedLanguages = ['es', 'ca', 'en'] as const
export type SupportedLanguage = (typeof supportedLanguages)[number]
export const defaultLanguage: SupportedLanguage = 'es'

/** El español va en el arranque (es el fallback); el resto, bajo demanda. */
const lazyLocales: Record<string, () => Promise<ResourceKey>> = {
  ca: () => import('./locales/ca').then((module) => module.ca),
  en: () => import('./locales/en').then((module) => module.en),
}

const lazyBackend: BackendModule = {
  type: 'backend',
  init: () => undefined,
  read: (language, _namespace, callback) => {
    const load = lazyLocales[language]
    if (!load) {
      callback(null, {})
      return
    }
    load().then(
      (resources) => callback(null, resources),
      (error: Error) => callback(error, null),
    )
  },
}

/** Se resuelve cuando el idioma detectado está listo para pintar. */
export const i18nReady: Promise<unknown> = i18n
  .use(lazyBackend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      es: { translation: es },
    },
    partialBundledLanguages: true,
    // «en-GB» usa «en»: no hay variantes regionales que cargar.
    load: 'languageOnly',
    supportedLngs: [...supportedLanguages],
    nonExplicitSupportedLngs: true,
    fallbackLng: defaultLanguage,
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'lliure.lang',
    },
    interpolation: {
      escapeValue: false,
    },
  })

export default i18n
