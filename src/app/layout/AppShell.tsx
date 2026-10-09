import { useTranslation } from 'react-i18next'
import { Outlet } from 'react-router'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { BottomNav } from './BottomNav'

export function AppShell() {
  const { t } = useTranslation()

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header
        className="flex items-start justify-between gap-2 px-4 pb-2"
        style={{ paddingTop: 'calc(var(--app-safe-top) + 0.75rem)' }}
      >
        <div className="min-w-0">
          <p className="text-sm font-semibold">{t('app.name')}</p>
          <p className="truncate text-xs text-foreground/60">
            {t('app.tagline')}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
      </header>

      <main className="flex-1 px-4 pb-4">
        <Outlet />
      </main>

      <BottomNav />
    </div>
  )
}
