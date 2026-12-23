import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

type FlokiBubbleProps = {
  children: ReactNode
  /** Sobre un bloque de color, el bocadillo es de papel. */
  onTone?: boolean
}

/**
 * Bocadillo de Floki para mensajes cortos. Mantenlo montado y cambia su
 * contenido: así el lector de pantalla anuncia cada mensaje nuevo.
 */
export function FlokiBubble({ children, onTone = false }: FlokiBubbleProps) {
  const { t } = useTranslation()
  return (
    <div
      aria-live="polite"
      className={[
        'relative rounded-3xl px-4 py-3',
        onTone ? 'bg-tone-paper text-tone-deep' : 'panel',
      ].join(' ')}
    >
      <span
        aria-hidden="true"
        className={[
          'absolute top-1/2 -left-2 size-4 -translate-y-1/2 rotate-45 rounded-[3px]',
          onTone
            ? 'bg-tone-paper'
            : 'border-b-2 border-l-2 border-border bg-surface',
        ].join(' ')}
      />
      <p
        className={`font-display text-sm ${onTone ? 'text-tone-deep' : 'text-accent'}`}
      >
        {t('gamification.floki')}
      </p>
      <div className="text-[15px] leading-snug">{children}</div>
    </div>
  )
}
