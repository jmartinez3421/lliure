import type { SelectHTMLAttributes } from 'react'
import { ChevronDownIcon } from './icons'

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  /** `sm` para controles densos en filas; `md` para formularios. */
  controlSize?: 'sm' | 'md'
  /** Ocupa el ancho disponible (por defecto). `false` para ancho intrínseco. */
  fullWidth?: boolean
}

/**
 * Select nativo con flecha propia y espacio a la derecha. Evita que el icono de
 * despliegue quede pegado al borde y da un foco visible consistente.
 */
export function Select({
  className = '',
  controlSize = 'md',
  fullWidth = true,
  children,
  ...props
}: SelectProps) {
  const sizing =
    controlSize === 'sm'
      ? 'py-1.5 pl-3 pr-9 text-xs'
      : 'py-2 pl-3 pr-10 text-sm'

  return (
    <span
      className={[
        'relative flex items-center',
        fullWidth ? 'w-full' : 'w-auto',
      ].join(' ')}
    >
      <select
        {...props}
        className={[
          'appearance-none rounded-md border border-field-border bg-surface text-foreground',
          'transition-colors hover:border-accent/60',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
          fullWidth ? 'w-full' : 'w-auto',
          sizing,
          className,
        ].join(' ')}
      >
        {children}
      </select>
      <ChevronDownIcon
        className={[
          'pointer-events-none absolute text-muted',
          controlSize === 'sm' ? 'right-2.5 h-3.5 w-3.5' : 'right-3 h-4 w-4',
        ].join(' ')}
      />
    </span>
  )
}
