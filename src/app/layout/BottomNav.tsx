import { motion, useReducedMotion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { tapScale } from '@/components/motion/variants'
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

/**
 * Navegación inferior en cápsula flotante: cinco destinos con etiqueta siempre
 * visible. El activo se marca con un círculo de tinta (no con el color de
 * marca), para que el acento quede reservado a la acción primaria.
 */
export function BottomNav() {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()

  return (
    <nav
      aria-label={t('nav.primary')}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3.5"
      style={{ paddingBottom: 'max(14px, var(--app-safe-bottom))' }}
    >
      <div className="pointer-events-auto mx-auto flex h-16 max-w-lg items-center gap-0.5 rounded-full border border-border bg-surface/90 px-1.5 shadow-lg shadow-black/5 backdrop-blur-xl">
        {items.map(({ to, labelKey, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              [
                'relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[10px] transition-colors',
                isActive
                  ? 'text-nav-active-foreground'
                  : 'text-muted hover:text-foreground',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                {isActive ? (
                  reduceMotion ? (
                    <span
                      aria-hidden
                      className="absolute top-1/2 left-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full bg-nav-active"
                    />
                  ) : (
                    <motion.span
                      layoutId="nav-active"
                      aria-hidden
                      className="absolute top-1/2 left-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full bg-nav-active"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 34,
                      }}
                    />
                  )
                ) : null}
                <motion.span
                  className="relative flex"
                  whileTap={reduceMotion ? undefined : tapScale}
                >
                  <Icon className="h-[22px] w-[22px]" />
                </motion.span>
                <span
                  className={[
                    'relative leading-none',
                    isActive ? 'font-semibold' : 'font-medium',
                  ].join(' ')}
                >
                  {t(labelKey)}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
