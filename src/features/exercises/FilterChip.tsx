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
      className="chip-key"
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
      <legend className="mb-2.5 font-display text-base">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  )
}
