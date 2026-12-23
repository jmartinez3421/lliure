import type { ReactNode } from 'react'

type SectionHeadingProps = {
  children: ReactNode
  id?: string
  /** Dato o enlace a la derecha. */
  action?: ReactNode
}

/** Título de sección fuera de tarjetas: grande, con su acción al lado. */
export function SectionHeading({ children, id, action }: SectionHeadingProps) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <h2 id={id} className="min-w-0 text-xl leading-tight">
        {children}
      </h2>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}
