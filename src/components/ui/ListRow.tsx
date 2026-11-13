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
  /**
   * `row`: fila discreta con separador (por defecto). `card`: superficie
   * redondeada y compacta para listas con más aire.
   */
  variant?: 'row' | 'card'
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
  variant = 'row',
}: ListRowProps) {
  const titleId = useId()
  const card = variant === 'card'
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
      {card ? null : <Chevron />}
    </>
  )

  return (
    <div
      className={[
        'flex gap-3',
        card
          ? 'items-start rounded-2xl bg-surface p-3.5'
          : 'items-center border-b border-border last:border-b-0',
      ].join(' ')}
    >
      {to ? (
        <Link
          to={to}
          aria-labelledby={titleId}
          className={[
            'flex min-w-0 flex-1 items-center gap-3',
            card ? '-my-3.5 -ml-3.5 py-3.5 pl-3.5' : 'min-h-14 py-2',
          ].join(' ')}
        >
          {content}
        </Link>
      ) : onPress ? (
        <button
          type="button"
          onClick={onPress}
          aria-labelledby={titleId}
          className={[
            'flex min-w-0 flex-1 items-center gap-3 text-left',
            card ? '-my-3.5 -ml-3.5 py-3.5 pl-3.5' : 'min-h-14 py-2',
          ].join(' ')}
        >
          {content}
        </button>
      ) : (
        <div
          className={[
            'flex min-w-0 flex-1 items-center gap-3',
            card ? '' : 'min-h-14 py-2',
          ].join(' ')}
        >
          {content}
        </div>
      )}
      {trailing ? (
        <span className={card ? '-mt-1.5 -mr-1.5 shrink-0' : 'shrink-0'}>
          {trailing}
        </span>
      ) : null}
    </div>
  )
}
