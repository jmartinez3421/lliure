import { useTheme } from '@heroui/react'
import type { ReactNode } from 'react'
import { ThemeContext, type AppTheme } from './theme'

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { theme, resolvedTheme, setTheme } = useTheme('dark')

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
