import { useTheme } from '@heroui/react'
import { useEffect, type ReactNode } from 'react'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { ThemeContext, type AppTheme } from './theme'

/**
 * Monta el tema de HeroUI (dark/light/system) y lo sincroniza con los ajustes
 * persistidos. `AppSettings.theme` es la fuente de verdad; HeroUI aplica la
 * clase/`data-theme` al documento.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const repositories = useRepositoriesOrNull()
  const { theme, resolvedTheme, setTheme } = useTheme('system')

  useEffect(() => {
    if (!repositories) return
    let active = true
    repositories.settings
      .get()
      .then((settings) => {
        if (active && settings?.theme) setTheme(settings.theme)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [repositories, setTheme])

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme: (next: AppTheme) => setTheme(next),
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}
