import { useLayoutEffect } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router'
import { PageTransition } from '@/components/motion/PageTransition'
import { BottomNav } from './BottomNav'

export function AppShell() {
  const location = useLocation()
  const navigation = useNavigationType()

  // Cada pantalla empieza por arriba; al volver atrás, donde se dejó.
  useLayoutEffect(() => {
    if (navigation !== 'POP') window.scrollTo(0, 0)
  }, [location.pathname, navigation])

  return (
    <div className="flex min-h-dvh flex-col text-foreground">
      <main
        className="flex-1 px-4 pb-[calc(var(--app-safe-bottom)+108px)]"
        style={{ paddingTop: 'calc(var(--app-safe-top) + 1rem)' }}
      >
        <PageTransition key={location.pathname}>
          <Outlet />
        </PageTransition>
      </main>

      <BottomNav />
    </div>
  )
}
