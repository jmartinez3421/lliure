import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Card } from '@heroui/react'
import { SectionTitle } from '@/components/ui/SectionTitle'
import {
  BREATH_LIMITS,
  breathingDurationMinutes,
  clampCycles,
  fixedBreathingPreset,
  patternLabel,
} from '@/domain/breathing'
import type {
  BreathPattern,
  BreathingModeId,
  FixedBreathingPreset,
} from '@/domain/breathing/types'
import { BreathingCustomForm } from './BreathingCustomForm'
import { BreathingEvolution } from './BreathingEvolution'
import { BreathingPresetSelector } from './BreathingPresetSelector'
import { useStartBreathing } from './startBreathing'
import { useBreathingData } from './useBreathingData'

function FixedPresetCard({ preset }: { preset: FixedBreathingPreset }) {
  const { t } = useTranslation()
  const start = useStartBreathing()
  const [cycles, setCycles] = useState(preset.defaultCycles)
  const minutes = breathingDurationMinutes(preset.pattern, cycles)

  function adjust(delta: number) {
    setCycles((current) => clampCycles(current + delta))
  }

  return (
    <Card>
      <Card.Header>
        <SectionTitle>{t(preset.nameKey)}</SectionTitle>
        <Card.Description>{t(preset.descriptionKey)}</Card.Description>
      </Card.Header>
      <Card.Content className="flex flex-col gap-3">
        <p className="text-sm text-muted">{t(preset.usesKey)}</p>
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-xs">
          <div className="flex gap-1">
            <dt className="text-muted">{t('breathing.patternLabel')}</dt>
            <dd className="tabular-nums text-foreground">
              {patternLabel(preset.pattern)}
            </dd>
          </div>
          <div className="flex gap-1">
            <dt className="text-muted">{t('breathing.durationLabel')}</dt>
            <dd className="tabular-nums text-foreground">
              {t('breathing.minutes', { count: minutes })}
            </dd>
          </div>
        </dl>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-muted">
            {t('breathing.custom.cycles')}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={t('onboarding.decrease')}
              disabled={cycles <= BREATH_LIMITS.minCycles}
              onClick={() => adjust(-1)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-field-border text-lg text-foreground disabled:opacity-40"
            >
              −
            </button>
            <span className="w-8 text-center text-base font-medium tabular-nums">
              {cycles}
            </span>
            <button
              type="button"
              aria-label={t('onboarding.increase')}
              disabled={cycles >= BREATH_LIMITS.maxCycles}
              onClick={() => adjust(1)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-field-border text-lg text-foreground disabled:opacity-40"
            >
              +
            </button>
          </div>
        </div>

        <Button
          variant="primary"
          className="self-start"
          onPress={() =>
            start({
              mode: preset.id,
              custom: false,
              presetId: preset.id,
              presetNameKey: preset.nameKey,
              pattern: preset.pattern,
              cycles,
            })
          }
        >
          {t('breathing.start')}
        </Button>
      </Card.Content>
    </Card>
  )
}

export function BreathingPage() {
  const { t } = useTranslation()
  const [selected, setSelected] = useState<BreathingModeId>('box')
  const start = useStartBreathing()
  const { sessions, presets, savePreset, deletePreset } = useBreathingData()
  const [nowMs] = useState(() => Date.now())

  return (
    <section className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold">{t('pages.breathing.title')}</h1>
        <p className="text-sm text-muted">{t('pages.breathing.subtitle')}</p>
      </div>

      <BreathingPresetSelector selected={selected} onSelect={setSelected} />

      {selected === 'custom' ? (
        <Card>
          <Card.Header>
            <SectionTitle>{t('breathing.custom.title')}</SectionTitle>
            <Card.Description>
              {t('breathing.presets.custom.description')}
            </Card.Description>
          </Card.Header>
          <Card.Content>
            <BreathingCustomForm
              presets={presets}
              onSavePreset={savePreset}
              onDeletePreset={deletePreset}
              onStart={(config: {
                pattern: BreathPattern
                cycles: number
                presetName?: string
              }) =>
                start({
                  mode: 'custom',
                  custom: true,
                  presetName: config.presetName,
                  pattern: config.pattern,
                  cycles: config.cycles,
                })
              }
            />
          </Card.Content>
        </Card>
      ) : (
        <FixedPresetCard
          key={selected}
          preset={fixedBreathingPreset(selected)}
        />
      )}

      <p className="text-xs text-muted">{t('breathing.disclaimer')}</p>

      <BreathingEvolution sessions={sessions} nowMs={nowMs} />
    </section>
  )
}
