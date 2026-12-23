import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { TactileButton } from '@/components/gamification/TactileButton'
import { FlokiIdle } from '@/components/mascot/FlokiIdle'
import { PlayIcon } from '@/components/ui/icons'
import { NumberInput } from '@/components/ui/NumberInput'
import { PageHeader } from '@/components/ui/PageHeader'
import { toneClass, wellnessTone } from '@/components/ui/tones'
import {
  TIMER_INTERVALS,
  TIMER_LIMITS,
  type WellnessProtocol,
} from '@/content/wellness'
import { breathCycleSeconds } from '@/domain/breathing'
import type { SupportedLocale } from '@/domain/shared/locales'
import type { WellnessConfig, WellnessOptions } from '@/domain/wellness/types'
import { isSpeechSupported } from '@/infrastructure/audio/speech'
import { newId } from '@/lib/id'
import { ChoiceChips } from './ChoiceChips'
import { CustomBreathForm } from './CustomBreathForm'
import { OptionToggles } from './OptionToggles'
import { CUSTOM_SLUG } from './timeline'
import { useWellnessData } from './useWellnessData'

const DEFAULTS: WellnessOptions = {
  bells: true,
  ambient: false,
  haptics: true,
  voice: false,
}

/** Parte de los ajustes generales de sonido, vibración y voz. */
function useOptions() {
  const repositories = useRepositoriesOrNull()
  const [options, setOptions] = useState(DEFAULTS)
  useEffect(() => {
    let active = true
    repositories?.settings
      .get()
      .then((settings) => {
        if (!active || !settings) return
        setOptions({
          bells: settings.sound,
          ambient: false,
          haptics: settings.haptics,
          voice: settings.voice && isSpeechSupported(),
        })
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [repositories])
  return [options, setOptions] as const
}

type SetupProps = {
  onStart: (config: WellnessConfig) => void
}

/** Duración, ritmo y sonido antes de empezar. */
export function WellnessSetup({
  protocol,
  suggestedMinutes,
  onStart,
}: SetupProps & { protocol: WellnessProtocol; suggestedMinutes?: number }) {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const [options, setOptions] = useOptions()
  const [minutes, setMinutes] = useState(() =>
    suggestedMinutes && protocol.minutes.includes(suggestedMinutes)
      ? suggestedMinutes
      : protocol.minutes[Math.min(1, protocol.minutes.length - 1)]!,
  )
  const [pace, setPace] = useState<string>('normal')
  const [interval, setIntervalMinutes] = useState(0)
  const paces = protocol.kind === 'breathing' ? protocol.paces : []
  const holds = paces.some((item) =>
    item.cycle.some(({ phase }) => phase.startsWith('hold')),
  )

  return (
    <section
      className={`${toneClass(wellnessTone(protocol.slug))} flex flex-1 flex-col gap-5`}
    >
      <PageHeader title={protocol.name[locale]} />
      <div className="block-tone flex items-center gap-1 pr-4">
        <FlokiIdle mood="lotus" className="w-36 shrink-0" />
        <p className="py-4 text-[15px] leading-snug">
          {protocol.about[locale]}
        </p>
      </div>

      <ChoiceChips
        title={t('calm.howLong')}
        value={minutes}
        onChange={setMinutes}
        options={protocol.minutes.map((value) => ({
          value,
          label: t('calm.minutes', { count: value }),
        }))}
      />

      {protocol.kind === 'timer' ? (
        <>
          <label className="flex items-center gap-3 text-sm">
            {t('calm.exactMinutes')}
            <NumberInput
              min={TIMER_LIMITS.min}
              max={TIMER_LIMITS.max}
              value={minutes}
              onChange={(value) =>
                setMinutes(
                  Math.min(
                    TIMER_LIMITS.max,
                    Math.max(TIMER_LIMITS.min, Math.round(value)),
                  ),
                )
              }
              fullWidth={false}
              className="w-24"
            />
          </label>
          <ChoiceChips
            title={t('calm.interval')}
            value={interval}
            onChange={setIntervalMinutes}
            options={[0, ...TIMER_INTERVALS].map((value) => ({
              value,
              label: value
                ? t('calm.every', { count: value })
                : t('calm.noInterval'),
            }))}
          />
        </>
      ) : null}

      {paces.length > 1 ? (
        <ChoiceChips
          title={t('calm.pace')}
          value={pace}
          onChange={setPace}
          options={paces.map((item) => ({
            value: item.id as string,
            label: `${t(`calm.paces.${item.id}`)} · ${item.cycle
              .map((step) => step.seconds.toLocaleString(locale))
              .join('–')}`,
          }))}
        />
      ) : null}

      <OptionToggles
        options={options}
        onChange={setOptions}
        withVoice={protocol.kind === 'meditation'}
      />

      <TactileButton
        className="mt-auto w-full"
        onPress={() =>
          onStart({
            sessionId: newId(),
            kind: protocol.kind,
            slug: protocol.slug,
            seconds: minutes * 60,
            pace: paces.length > 1 ? pace : undefined,
            intervalMinutes: interval || undefined,
            options,
          })
        }
      >
        <PlayIcon />
        {t('calm.start')}
      </TactileButton>

      <p className="text-xs text-muted">
        {holds ? `${t('calm.holdWarning')} ` : ''}
        {t('calm.safety')}
      </p>
    </section>
  )
}

/** Respiración con un patrón propio, guardable como preset. */
export function CustomBreathSetup({ onStart }: SetupProps) {
  const { t } = useTranslation()
  const [options, setOptions] = useOptions()
  const { presets, savePreset, deletePreset } = useWellnessData()
  return (
    <section className="flex flex-col gap-5">
      <PageHeader
        title={t('calm.custom.name')}
        description={t('calm.custom.summary')}
      />
      <OptionToggles
        options={options}
        onChange={setOptions}
        withVoice={false}
      />
      <CustomBreathForm
        presets={presets}
        onSavePreset={savePreset}
        onDeletePreset={deletePreset}
        onStart={({ pattern, cycles, presetName }) =>
          onStart({
            sessionId: newId(),
            kind: 'breathing',
            slug: CUSTOM_SLUG,
            seconds: breathCycleSeconds(pattern) * cycles,
            custom: { pattern, name: presetName },
            options,
          })
        }
      />
      <p className="text-xs text-muted">
        {t('calm.holdWarning')} {t('calm.safety')}
      </p>
    </section>
  )
}
