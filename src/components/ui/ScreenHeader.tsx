import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ChevronLeftIcon } from './icons'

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
      <div className="flex min-w-0 flex-1 items-start gap-1">
        {showBack ? (
          <button
            type="button"
            aria-label={t('nav.back')}
            onClick={() => (backTo ? void navigate(backTo) : void navigate(-1))}
            className="relative -ml-2 flex size-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors before:absolute before:-inset-1.5 before:content-[''] active:bg-surface-secondary"
          >
            <ChevronLeftIcon className="h-6 w-6" />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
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
