import { motion, useReducedMotionConfig } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { tapScale } from '@/components/motion/variants'
import {
  BreatheIcon,
  DenIcon,
  ExploreIcon,
  PathIcon,
} from '@/components/ui/icons'
import { activeNavId } from './nav-items'

const items = [
  { id: 'path', to: '/', labelKey: 'nav.path', Icon: PathIcon },
  { id: 'calm', to: '/wellness', labelKey: 'nav.calm', Icon: BreatheIcon },
  { id: 'explore', to: '/explore', labelKey: 'nav.explore', Icon: ExploreIcon },
  { id: 'den', to: '/den', labelKey: 'nav.den', Icon: DenIcon },
] as const

/**
 * Navegación inferior en cápsula flotante: cuatro destinos con etiqueta siempre
 * visible. El activo se marca con un círculo de tinta (no con el color de
 * marca), para que el acento quede reservado a la acción primaria.
 */
export function BottomNav() {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotionConfig()
  const activeId = activeNavId(useLocation().pathname)

  return (
    <nav
      aria-label={t('nav.primary')}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3.5"
      style={{ paddingBottom: 'max(14px, var(--app-safe-bottom))' }}
    >
      <div className="pointer-events-auto mx-auto flex h-16 w-fit items-center gap-1.5 rounded-full border border-border bg-surface/90 px-1 shadow-lg shadow-black/5 backdrop-blur-xl">
        {items.map(({ id, to, labelKey, Icon }) => {
          const isActive = id === activeId
          return (
            <Link
              key={to}
              to={to}
              aria-current={isActive ? 'page' : undefined}
              className={[
                'relative flex min-h-14 min-w-16 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[10px] transition-colors',
                isActive
                  ? 'text-nav-active-foreground'
                  : 'text-muted hover:text-foreground',
              ].join(' ')}
            >
              {isActive ? (
                reduceMotion ? (
                  <span
                    aria-hidden
                    className="absolute inset-x-0 top-1/2 h-14 -translate-y-1/2 rounded-full bg-nav-active"
                  />
                ) : (
                  <motion.span
                    layoutId="nav-active"
                    aria-hidden
                    className="absolute inset-x-0 top-1/2 h-14 -translate-y-1/2 rounded-full bg-nav-active"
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
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
