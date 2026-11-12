import type { ReactNode } from 'react'
import { ScreenHeader } from './ScreenHeader'

type PageHeaderProps = {
  title: string
  description?: string
  backTo?: string
  children?: ReactNode
}

/**
 * Cabecera de pantallas anidadas: atrás accesible, título, descripción y
 * acciones. Delega el aspecto en `ScreenHeader`.
 */
export function PageHeader({
  title,
  description,
  backTo,
  children,
}: PageHeaderProps) {
  return (
    <ScreenHeader
      title={title}
      description={description}
      backTo={backTo}
      showBack
      action={children}
    />
  )
}
