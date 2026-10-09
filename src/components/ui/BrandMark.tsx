import { useState } from 'react'
import { useTranslation } from 'react-i18next'

type BrandMarkProps = {
  /** Oculta el lema (para cabeceras compactas). */
  compact?: boolean
}

/**
 * Marca de Lliure: símbolo (si existe `public/lliure-symbol.svg`) + nombre.
 * El icono es decorativo (sin texto dentro); el nombre va aparte.
 */
export function BrandMark({ compact = false }: BrandMarkProps) {
  const { t } = useTranslation()
  const [showSymbol, setShowSymbol] = useState(true)

  return (
    <span className="flex min-w-0 items-center gap-2">
      {showSymbol ? (
        <img
          src="/lliure-symbol.svg"
          alt=""
          width={28}
          height={28}
          className="h-7 w-7 shrink-0"
          onError={() => setShowSymbol(false)}
        />
      ) : null}
      <span className="flex min-w-0 flex-col leading-none">
        <span className="text-gradient-accent text-base font-semibold tracking-tight">
          {t('app.name')}
        </span>
        {!compact ? (
          <span className="truncate text-xs text-muted">
            {t('app.tagline')}
          </span>
        ) : null}
      </span>
    </span>
  )
}
