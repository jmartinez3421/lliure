import { useTranslation } from 'react-i18next'

/** Bloque de carga con pulso, respeta `prefers-reduced-motion`. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={[
        'animate-pulse rounded-md bg-surface-secondary',
        className ?? 'h-4 w-full',
      ].join(' ')}
    />
  )
}

/** Esqueleto de página: cabecera + tarjetas, anunciado como ocupado. */
export function PageSkeleton() {
  const { t } = useTranslation()
  return (
    <div
      className="flex flex-col gap-4"
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">{t('common.loading')}</span>
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-24 w-full rounded-2xl" />
      <Skeleton className="h-16 w-full rounded-2xl" />
      <Skeleton className="h-16 w-full rounded-2xl" />
    </div>
  )
}
