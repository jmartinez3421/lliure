import type { SelectHTMLAttributes } from 'react'
import { CaretDownIcon } from './icons'

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  /** `sm` para controles densos en filas; `md` para formularios. */
  controlSize?: 'sm' | 'md'
  /** Ocupa el ancho disponible (por defecto). `false` para ancho intrínseco. */
  fullWidth?: boolean
}

/**
 * Select nativo con flecha triangular propia. El texto y la flecha comparten el
 * mismo margen interior (12 px), y el texto reserva el hueco de la flecha para
 * que nunca quede pegado al borde ni debajo del icono.
 */
export function Select({
  className = '',
  controlSize = 'md',
  fullWidth = true,
  children,
  ...props
}: SelectProps) {
  const sizing =
    controlSize === 'sm' ? 'py-1.5 pr-8 pl-3 text-xs' : 'py-2 pr-9 pl-3 text-sm'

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
          'rounded-field appearance-none border border-field-border bg-surface text-foreground',
          'transition-colors hover:border-accent/60',
          'focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none',
          fullWidth ? 'w-full' : 'w-auto',
          sizing,
          className,
        ].join(' ')}
      >
        {children}
      </select>
      <CaretDownIcon
        className={[
          'pointer-events-none absolute right-3 text-muted',
          controlSize === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4',
        ].join(' ')}
      />
    </span>
  )
}
