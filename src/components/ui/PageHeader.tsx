import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

type PageHeaderProps = {
  title: string
  description?: string
  backTo?: string
  children?: ReactNode
}

/**
 * Cabecera común de pantallas anidadas: atrás accesible, título, descripción y
 * acciones. `backTo` permite volver a un destino estable; sin él usa el
 * historial.
 */
export function PageHeader({
  title,
  description,
  backTo,
  children,
}: PageHeaderProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <header className="flex items-start justify-between gap-2">
      <div className="flex min-w-0 items-start gap-2">
        <button
          type="button"
          onClick={() => (backTo ? void navigate(backTo) : void navigate(-1))}
          aria-label={t('nav.back')}
          className="min-h-11 min-w-11 shrink-0 rounded-md text-left text-xl text-muted"
        >
          ←
        </button>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{title}</h1>
          {description ? (
            <p className="text-sm text-muted">{description}</p>
          ) : null}
        </div>
      </div>
      {children}
    </header>
  )
}
