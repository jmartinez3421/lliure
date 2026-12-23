import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

/**
 * Bocadillo de Floki para mensajes cortos. Mantenlo montado y cambia su
 * contenido: así el lector de pantalla anuncia cada mensaje nuevo.
 */
export function FlokiBubble({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div
      aria-live="polite"
      className="rounded-2xl rounded-tl-sm bg-surface px-4 py-3"
    >
      <p className="text-xs font-semibold text-accent">
        {t('gamification.floki')}
      </p>
      <div className="mt-0.5 text-sm">{children}</div>
    </div>
  )
}
