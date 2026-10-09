import { Card } from '@heroui/react'
import type { ReactNode } from 'react'

type SectionTitleProps = {
  children: ReactNode
}

/**
 * Título de sección dentro de un `Card`, renderizado como `<h2>` para mantener
 * un orden de encabezados correcto (h1 → h2). El título por defecto usa `<h3>`.
 */
export function SectionTitle({ children }: SectionTitleProps) {
  return (
    <Card.Title render={(props) => <h2 {...props} />}>{children}</Card.Title>
  )
}
