import { createContext, useContext } from 'react'

export type AppTheme = 'dark' | 'light' | 'system'

export type ThemeContextValue = {
  theme: string
  resolvedTheme: string | undefined
  setTheme: (theme: AppTheme) => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)

export function useAppTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useAppTheme must be used within a ThemeProvider')
  }
  return context
}
