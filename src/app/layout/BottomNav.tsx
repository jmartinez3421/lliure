import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import {
  ExercisesIcon,
  ProfileIcon,
  ProgressIcon,
  RoutinesIcon,
  TodayIcon,
} from '@/components/ui/icons'

const items = [
  { to: '/today', labelKey: 'nav.today', Icon: TodayIcon },
  { to: '/routines', labelKey: 'nav.routines', Icon: RoutinesIcon },
  { to: '/exercises', labelKey: 'nav.exercises', Icon: ExercisesIcon },
  { to: '/progress', labelKey: 'nav.progress', Icon: ProgressIcon },
  { to: '/profile', labelKey: 'nav.profile', Icon: ProfileIcon },
] as const

export function BottomNav() {
  const { t } = useTranslation()

  return (
    <nav
      aria-label={t('nav.primary')}
      className="sticky bottom-0 flex border-t border-foreground/10 bg-background/95 backdrop-blur"
      style={{ paddingBottom: 'var(--app-safe-bottom)' }}
    >
      {items.map(({ to, labelKey, Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            [
              'flex min-h-14 flex-1 flex-col items-center justify-center gap-1 px-1 py-2 text-xs transition-colors',
              isActive
                ? 'text-accent'
                : 'text-foreground/60 hover:text-foreground',
            ].join(' ')
          }
        >
          {({ isActive }) => (
            <>
              <Icon className="h-6 w-6" />
              <span className={isActive ? 'font-medium' : undefined}>
                {t(labelKey)}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
