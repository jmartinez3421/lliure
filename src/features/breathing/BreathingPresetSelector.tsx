import { useTranslation } from 'react-i18next'
import { FIXED_BREATHING_PRESETS, patternLabel } from '@/domain/breathing'
import type { BreathingModeId } from '@/domain/breathing/types'

type BreathingPresetSelectorProps = {
  selected: BreathingModeId
  onSelect: (id: BreathingModeId) => void
}

type Option = {
  id: BreathingModeId
  nameKey: string
  pattern?: string
}

/**
 * Selector superior: grid 2×2 con los tres modos fijos y la respiración
 * personalizada. La descripción de cada modo se muestra debajo, al seleccionarlo.
 */
export function BreathingPresetSelector({
  selected,
  onSelect,
}: BreathingPresetSelectorProps) {
  const { t } = useTranslation()

  const options: Option[] = [
    ...FIXED_BREATHING_PRESETS.map((preset) => ({
      id: preset.id,
      nameKey: preset.nameKey,
      pattern: patternLabel(preset.pattern),
    })),
    { id: 'custom', nameKey: 'breathing.presets.custom.name' },
  ]

  return (
    <div
      role="group"
      aria-label={t('breathing.selectorLabel')}
      className="grid grid-cols-2 gap-2"
    >
      {options.map((option) => {
        const isSelected = selected === option.id
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(option.id)}
            className={[
              'flex min-h-20 flex-col items-start justify-between gap-2 rounded-xl border p-3 text-left transition-colors',
              isSelected
                ? 'border-accent bg-accent-soft'
                : 'border-border bg-surface hover:border-field-border',
            ].join(' ')}
          >
            <span className="text-sm font-medium leading-tight text-foreground">
              {t(option.nameKey)}
            </span>
            {option.pattern ? (
              <span
                className={[
                  'rounded-full px-2 py-0.5 text-xs tabular-nums text-accent',
                  isSelected ? 'bg-surface' : 'bg-surface-secondary',
                ].join(' ')}
              >
                {option.pattern}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
