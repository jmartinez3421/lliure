import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { pageVariants } from './variants'

type PageTransitionProps = {
  children: ReactNode
  className?: string
}

/**
 * Envuelve el contenido de una pantalla para animar su entrada. Se monta con
 * `key` por ruta, de modo que cada navegación reproduce la animación.
 */
export function PageTransition({ children, className }: PageTransitionProps) {
  return (
    <motion.div
      variants={pageVariants}
      initial="hidden"
      animate="show"
      className={className}
    >
      {children}
    </motion.div>
  )
}
