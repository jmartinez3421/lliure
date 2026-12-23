import { useTranslation } from 'react-i18next'
import { StarIcon, StarOutlineIcon } from './icons'

type FavoriteButtonProps = {
  selected: boolean
  onToggle: () => void
  className?: string
}

/** Estrella de favorito: rellena o hueca, con su estado para el lector. */
export function FavoriteButton({
  selected,
  onToggle,
  className = '',
}: FavoriteButtonProps) {
  const { t } = useTranslation()
  const Icon = selected ? StarIcon : StarOutlineIcon
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={selected ? t('favorites.remove') : t('favorites.add')}
      onClick={onToggle}
      className={`flex size-11 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90 ${className}`}
    >
      <Icon className="size-6" />
    </button>
  )
}
