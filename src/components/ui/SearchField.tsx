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
      <HeroSearchField.Group className="h-13 items-center gap-2 rounded-2xl border-2 border-border bg-surface pr-1 pl-3 shadow-none">
        {/* HeroUI añade `ms-3` al icono: se anula para que el padding sea solo el del grupo. */}
        <HeroSearchField.SearchIcon className="ms-0 h-4.5 w-4.5 shrink-0 text-muted" />
        <HeroSearchField.Input
          placeholder={placeholder}
          className="h-full min-w-0 flex-1 bg-transparent ps-0 text-base text-foreground outline-none placeholder:text-muted"
        />
        <HeroSearchField.ClearButton
          aria-label={t('exercises.searchClear')}
          className="relative me-0 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-secondary text-muted before:absolute before:-inset-1 before:content-['']"
        />
      </HeroSearchField.Group>
    </HeroSearchField>
  )
}
