import type { ReactNode } from 'react'

type FilterChipProps = {
  label: string
  selected: boolean
  onToggle: () => void
}

/** Pastilla de filtro: un único valor seleccionable por grupo. */
export function FilterChip({ label, selected, onToggle }: FilterChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={[
        'inline-flex min-h-11 items-center rounded-full px-3 text-[12.5px] transition-colors',
        selected
          ? 'bg-accent font-semibold text-accent-foreground'
          : 'bg-surface-secondary text-muted',
      ].join(' ')}
    >
      {label}
    </button>
  )
}

type FilterGroupProps = {
  label: string
  children: ReactNode
}

/** Grupo de filtros con su etiqueta y pastillas en flujo. */
export function FilterGroup({ label, children }: FilterGroupProps) {
  return (
    <fieldset className="border-b border-border py-3.5 last:border-b-0">
      <legend className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  )
}
