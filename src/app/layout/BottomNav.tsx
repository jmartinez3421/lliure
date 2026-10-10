import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { tapScale } from '@/components/motion/variants'
import {
  WaveIcon,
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
  { to: '/breathe', labelKey: 'nav.breathing', Icon: WaveIcon },
  { to: '/progress', labelKey: 'nav.progress', Icon: ProgressIcon },
  { to: '/profile', labelKey: 'nav.profile', Icon: ProfileIcon },
] as const

export function BottomNav() {
  const { t } = useTranslation()

  return (
    <nav
      aria-label={t('nav.primary')}
      className="sticky bottom-0 flex border-t border-border bg-background/95 backdrop-blur"
      style={{ paddingBottom: 'var(--app-safe-bottom)' }}
    >
      {items.map(({ to, labelKey, Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            [
              'relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 px-1 py-2 text-xs transition-colors',
              isActive ? 'text-accent' : 'text-muted hover:text-foreground',
            ].join(' ')
          }
        >
          {({ isActive }) => (
            <>
              <motion.span
                className="relative flex h-8 w-12 items-center justify-center"
                whileTap={tapScale}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              >
                {isActive ? (
                  <motion.span
                    layoutId="nav-active"
                    aria-hidden
                    className="nav-pill absolute inset-0 rounded-full"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                ) : null}
                <motion.span
                  className="relative flex"
                  animate={{ scale: isActive ? 1.1 : 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                >
                  <Icon className="h-6 w-6" />
                </motion.span>
              </motion.span>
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
