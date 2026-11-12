import { useId, type ReactNode } from 'react'
import { Link } from 'react-router'

type ListRowProps = {
  /** Renderiza la fila como enlace. */
  to?: string
  /** Renderiza la fila como botón. */
  onPress?: () => void
  icon?: ReactNode
  title: ReactNode
  meta?: ReactNode
  /** Acción independiente a la derecha (nunca dentro del enlace). */
  trailing?: ReactNode
}

function Chevron() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-4 w-4 shrink-0 text-muted"
    >
      <path d="M9 5l7 7-7 7" />
    </svg>
  )
}

/**
 * Fila discreta de lista: icono opcional, título, meta y chevron. Sustituye a
 * las tarjetas en los accesos secundarios para no cargar la pantalla.
 */
export function ListRow({
  to,
  onPress,
  icon,
  title,
  meta,
  trailing,
}: ListRowProps) {
  const titleId = useId()
  const content = (
    <>
      {icon ? <span className="shrink-0 text-muted">{icon}</span> : null}
      <span className="min-w-0 flex-1">
        <span id={titleId} className="block truncate text-[15px] font-medium">
          {title}
        </span>
        {meta ? (
          <span className="mt-0.5 block truncate text-[12.5px] text-muted">
            {meta}
          </span>
        ) : null}
      </span>
      <Chevron />
    </>
  )

  return (
    <div className="flex min-h-14 items-center gap-3 border-b border-border last:border-b-0">
      {to ? (
        <Link
          to={to}
          aria-labelledby={titleId}
          className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2"
        >
          {content}
        </Link>
      ) : onPress ? (
        <button
          type="button"
          onClick={onPress}
          aria-labelledby={titleId}
          className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 text-left"
        >
          {content}
        </button>
      ) : (
        <div className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2">
          {content}
        </div>
      )}
      {trailing ? <span className="shrink-0">{trailing}</span> : null}
    </div>
  )
}
