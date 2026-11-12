import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

type ScreenHeaderProps = {
  title: string
  description?: string
  action?: ReactNode
  /** Destino estable al volver; sin él se usa el historial. */
  backTo?: string
  /** Muestra el botón de atrás aunque no haya destino fijo. */
  showBack?: boolean
}

/**
 * Cabecera común: título grande como `<h1>`, descripción opcional y una acción
 * a la derecha. Sin marca ni tarjetas alrededor.
 */
export function ScreenHeader({
  title,
  description,
  action,
  backTo,
  showBack = backTo !== undefined,
}: ScreenHeaderProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <header className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-1">
        {showBack ? (
          <button
            type="button"
            aria-label={t('nav.back')}
            onClick={() => (backTo ? void navigate(backTo) : void navigate(-1))}
            className="-ml-1 flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-xl text-muted"
          >
            <span aria-hidden>←</span>
          </button>
        ) : null}
        <div className="min-w-0">
          <h1 className="text-[26px] leading-tight font-semibold tracking-tight">
            {title}
          </h1>
          {description ? (
            <p className="mt-1 text-sm text-muted">{description}</p>
          ) : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  )
}
