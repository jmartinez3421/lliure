import { SearchField as HeroSearchField } from '@heroui/react'
import { useTranslation } from 'react-i18next'

type SearchFieldProps = {
  value: string
  onChange: (value: string) => void
  placeholder: string
  /** Nombre accesible del campo. */
  label: string
}

/**
 * Buscador redondo de una sola línea: icono a la izquierda y botón de limpiar
 * a la derecha. Es el único control de la cabecera de la biblioteca.
 */
export function SearchField({
  value,
  onChange,
  placeholder,
  label,
}: SearchFieldProps) {
  const { t } = useTranslation()

  return (
    <HeroSearchField
      value={value}
      onChange={onChange}
      aria-label={label}
      fullWidth
      className="w-full"
    >
      <HeroSearchField.Group className="h-12 items-center gap-2.5 rounded-full border border-border bg-surface px-4">
        <HeroSearchField.SearchIcon className="h-4.5 w-4.5 shrink-0 text-muted" />
        <HeroSearchField.Input
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted"
        />
        <HeroSearchField.ClearButton
          aria-label={t('exercises.searchClear')}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-secondary text-muted"
        />
      </HeroSearchField.Group>
    </HeroSearchField>
  )
}
