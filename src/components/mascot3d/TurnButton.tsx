import { useTranslation } from 'react-i18next'
import { TurnIcon } from '@/components/ui/icons'

/** Gira a Floki un cuarto de vuelta, para quien no pueda arrastrar. */
export function TurnButton({
  onTurn,
  onTone = false,
}: {
  onTurn: () => void
  /** Sobre un bloque de color usa su tinta, que siempre contrasta. */
  onTone?: boolean
}) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      aria-label={t('mascot.rotate')}
      onClick={onTurn}
      className={`absolute right-1 bottom-1 grid size-11 place-items-center rounded-full ${
        onTone
          ? 'text-tone-ink active:bg-tone-edge'
          : 'text-muted active:bg-surface-tertiary'
      }`}
    >
      <TurnIcon className="size-6" />
    </button>
  )
}
