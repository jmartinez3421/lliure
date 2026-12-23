import { useTranslation } from 'react-i18next'

/** Bloque de carga con pulso, respeta `prefers-reduced-motion`. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={[
        'animate-pulse rounded-2xl bg-surface-tertiary',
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
      <Skeleton className="h-9 w-44" />
      <Skeleton className="h-52 w-full rounded-[1.75rem]" />
      <Skeleton className="h-20 w-full rounded-3xl" />
      <Skeleton className="h-20 w-full rounded-3xl" />
    </div>
  )
}
