import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { staggerContainer, staggerItem } from './variants'

type StaggerProps = {
  children: ReactNode
  className?: string
}

/** Contenedor genérico que escala la entrada de sus hijos. */
export function Stagger({ children, className }: StaggerProps) {
  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="show"
      className={className}
    >
      {children}
    </motion.div>
  )
}

/** Lista escalonada (renderiza `ul`). */
export function StaggerList({ children, className }: StaggerProps) {
  return (
    <motion.ul
      variants={staggerContainer}
      initial="hidden"
      animate="show"
      className={className}
    >
      {children}
    </motion.ul>
  )
}

/** Elemento de lista escalonado (renderiza `li`). */
export function StaggerItem({ children, className }: StaggerProps) {
  return (
    <motion.li variants={staggerItem} className={className}>
      {children}
    </motion.li>
  )
}

/** Bloque escalonado genérico (renderiza `div`). */
export function MotionItem({ children, className }: StaggerProps) {
  return (
    <motion.div variants={staggerItem} className={className}>
      {children}
    </motion.div>
  )
}
