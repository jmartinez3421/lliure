import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@heroui/react'
import { ConfirmActionDialog } from '@/components/ui/ConfirmActionDialog'
import { NumberInput } from '@/components/ui/NumberInput'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { TextField } from '@/components/ui/TextField'
import {
  BREATH_LIMITS,
  breathingDurationMinutes,
  clampBreathPattern,
  clampCycles,
  DEFAULT_CUSTOM_CYCLES,
  DEFAULT_CUSTOM_PATTERN,
  patternLabel,
  validateBreathPattern,
  validateCycles,
} from '@/domain/breathing'
import type {
  BreathPattern,
  CustomBreathingPreset,
} from '@/domain/breathing/types'
import { newId } from '@/lib/id'
import { nowIso } from '@/lib/time'

type BreathingCustomFormProps = {
  presets: CustomBreathingPreset[]
  onSavePreset: (preset: CustomBreathingPreset) => Promise<void> | void
  onDeletePreset: (id: string) => Promise<void> | void
  onStart: (config: {
    pattern: BreathPattern
    cycles: number
    presetName?: string
  }) => void
}

type Draft = {
  pattern: BreathPattern
  cycles: number
  name: string
}

const INITIAL_DRAFT: Draft = {
  pattern: DEFAULT_CUSTOM_PATTERN,
  cycles: DEFAULT_CUSTOM_CYCLES,
  name: '',
}

const PHASE_FIELDS: {
  key: keyof BreathPattern
  labelKey: string
  id: string
}[] = [
  {
    key: 'inhaleSeconds',
    labelKey: 'breathing.custom.inhale',
    id: 'breath-inhale',
  },
  {
    key: 'holdInSeconds',
    labelKey: 'breathing.custom.holdIn',
    id: 'breath-hold-in',
  },
  {
    key: 'exhaleSeconds',
    labelKey: 'breathing.custom.exhale',
    id: 'breath-exhale',
  },
  {
    key: 'holdOutSeconds',
    labelKey: 'breathing.custom.holdOut',
    id: 'breath-hold-out',
  },
]

/**
 * Configuración de la respiración personalizada + presets guardados. La lógica
 * de validación es pura (dominio); aquí solo se orquesta el formulario.
 */
export function BreathingCustomForm({
  presets,
  onSavePreset,
  onDeletePreset,
  onStart,
}: BreathingCustomFormProps) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState<Draft>(INITIAL_DRAFT)
  const [pendingPreset, setPendingPreset] =
    useState<CustomBreathingPreset | null>(null)

  const patternErrors = validateBreathPattern(draft.pattern)
  const cycleErrors = validateCycles(draft.cycles)
  const errors = [...patternErrors, ...cycleErrors]
  const valid = errors.length === 0
  const estimatedMinutes = breathingDurationMinutes(draft.pattern, draft.cycles)

  function updatePhase(key: keyof BreathPattern, value: number) {
    setDraft((current) => {
      const min = key === 'inhaleSeconds' || key === 'exhaleSeconds' ? 1 : 0
      const next = clampBreathPattern({
        ...current.pattern,
        [key]: Math.max(min, value),
      })
      return { ...current, pattern: next }
    })
  }

  function updateCycles(value: number) {
    setDraft((current) => ({ ...current, cycles: clampCycles(value) }))
  }

  function loadPreset(preset: CustomBreathingPreset) {
    setDraft({
      pattern: preset.pattern,
      cycles: preset.cycles,
      name: preset.name,
    })
  }

  function start() {
    if (!valid) return
    onStart({
      pattern: draft.pattern,
      cycles: draft.cycles,
      presetName: draft.name.trim() || undefined,
    })
  }

  async function save() {
    if (!valid || draft.name.trim() === '') return
    const timestamp = nowIso()
    const preset: CustomBreathingPreset = {
      id: newId(),
      name: draft.name.trim(),
      pattern: draft.pattern,
      cycles: draft.cycles,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    await onSavePreset(preset)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        {PHASE_FIELDS.map((field) => (
          <label
            key={field.key}
            htmlFor={field.id}
            className="flex flex-col gap-1 text-xs text-muted"
          >
            {t(field.labelKey)}
            <NumberInput
              id={field.id}
              min={
                field.key === 'inhaleSeconds' || field.key === 'exhaleSeconds'
                  ? 1
                  : 0
              }
              max={BREATH_LIMITS.maxPhaseSeconds}
              value={draft.pattern[field.key]}
              onChange={(value) => updatePhase(field.key, value)}
              className="tabular-nums"
            />
          </label>
        ))}
        <label
          htmlFor="breath-cycles"
          className="flex flex-col gap-1 text-xs text-muted"
        >
          {t('breathing.custom.cycles')}
          <NumberInput
            id="breath-cycles"
            min={BREATH_LIMITS.minCycles}
            max={BREATH_LIMITS.maxCycles}
            value={draft.cycles}
            onChange={updateCycles}
            className="tabular-nums"
          />
        </label>
      </div>

      <label
        htmlFor="breath-name"
        className="flex flex-col gap-1 text-xs text-muted"
      >
        {t('breathing.custom.name')}
        <TextField
          id="breath-name"
          type="text"
          value={draft.name}
          maxLength={40}
          placeholder={t('breathing.custom.namePlaceholder')}
          onChange={(event) =>
            setDraft((current) => ({ ...current, name: event.target.value }))
          }
        />
      </label>

      <p className="text-xs text-muted">
        {t('breathing.custom.patternLabel', {
          pattern: patternLabel(draft.pattern),
        })}{' '}
        · {t('breathing.custom.estimated', { count: estimatedMinutes })}
      </p>

      {errors.length > 0 ? (
        <ul className="flex flex-col gap-1 text-xs text-warning">
          {errors.map((error) => (
            <li key={error}>{t(error)}</li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button variant="primary" isDisabled={!valid} onPress={start}>
          {t('breathing.custom.start')}
        </Button>
        <Button
          variant="secondary"
          isDisabled={!valid || draft.name.trim() === ''}
          onPress={() => {
            void save()
          }}
        >
          {t('breathing.custom.save')}
        </Button>
      </div>

      <div>
        <SectionTitle>{t('breathing.custom.saved')}</SectionTitle>
        {presets.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            {t('breathing.custom.empty')}
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {presets.map((preset) => (
              <li
                key={preset.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface p-3 text-sm"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    {preset.name}
                  </span>
                  <span className="block text-xs tabular-nums text-muted">
                    {patternLabel(preset.pattern)} ·{' '}
                    {t('breathing.custom.cyclesShort', {
                      count: preset.cycles,
                    })}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loadPreset(preset)}
                    className="min-h-9 rounded-full border border-field-border px-3 text-xs"
                  >
                    {t('breathing.custom.use')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingPreset(preset)}
                    className="min-h-9 rounded-full border border-field-border px-3 text-xs text-danger"
                  >
                    {t('breathing.custom.delete')}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmActionDialog
        isOpen={pendingPreset !== null}
        onOpenChange={(open) => {
          if (!open) setPendingPreset(null)
        }}
        title={t('breathing.custom.deleteTitle')}
        message={t('breathing.custom.deleteWarning')}
        confirmLabel={t('breathing.custom.delete')}
        onConfirm={async () => {
          if (pendingPreset) await onDeletePreset(pendingPreset.id)
        }}
      />
    </div>
  )
}
