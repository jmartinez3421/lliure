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
import { toneClass, type Tone } from '@/components/ui/tones'
import { activeNavId } from './nav-items'

const items = [
  {
    id: 'path',
    to: '/',
    labelKey: 'nav.path',
    Icon: PathIcon,
    tone: 'mint',
  },
  {
    id: 'calm',
    to: '/wellness',
    labelKey: 'nav.calm',
    Icon: BreatheIcon,
    tone: 'aurora',
  },
  {
    id: 'explore',
    to: '/explore',
    labelKey: 'nav.explore',
    Icon: ExploreIcon,
    tone: 'glacier',
  },
  { id: 'den', to: '/den', labelKey: 'nav.den', Icon: DenIcon, tone: 'amber' },
] as const satisfies readonly { tone: Tone; [key: string]: unknown }[]

/**
 * Navegación inferior en cápsula flotante: cuatro destinos con etiqueta siempre
 * visible. El activo se rellena con el color de su territorio.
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
      <div className="pointer-events-auto mx-auto flex h-18 w-full max-w-sm items-center gap-1 rounded-[1.75rem] border-2 border-border bg-surface px-1.5 shadow-[0_4px_0_0_var(--edge)]">
        {items.map(({ id, to, labelKey, Icon, tone }) => {
          const isActive = id === activeId
          return (
            <Link
              key={to}
              to={to}
              aria-current={isActive ? 'page' : undefined}
              className={[
                toneClass(tone),
                'relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[1.25rem] px-1 text-xs transition-colors',
                isActive ? 'text-tone-ink' : 'text-muted hover:text-foreground',
              ].join(' ')}
            >
              {isActive ? (
                reduceMotion ? (
                  <span
                    aria-hidden
                    className="absolute inset-0 rounded-[1.25rem] bg-tone"
                  />
                ) : (
                  <motion.span
                    layoutId="nav-active"
                    aria-hidden
                    className="absolute inset-0 rounded-[1.25rem] bg-tone"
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
                <Icon className="size-7" />
              </motion.span>
              <span
                className={[
                  'relative leading-none',
                  isActive ? 'font-display' : 'font-semibold',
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
