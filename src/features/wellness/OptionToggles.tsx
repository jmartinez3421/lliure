import { useTranslation } from 'react-i18next'
import type { WellnessOptions } from '@/domain/wellness/types'
import { isSpeechSupported } from '@/infrastructure/audio/speech'

type OptionTogglesProps = {
  options: WellnessOptions
  onChange: (options: WellnessOptions) => void
  /** Solo las meditaciones tienen algo que leer. */
  withVoice: boolean
}

/** Campanas, brisa, vibración y voz. */
export function OptionToggles({
  options,
  onChange,
  withVoice,
}: OptionTogglesProps) {
  const { t } = useTranslation()
  const names: (keyof WellnessOptions)[] = ['bells', 'ambient', 'haptics']
  if (withVoice && isSpeechSupported()) names.push('voice')
  return (
    <div
      role="group"
      aria-label={t('calm.options.title')}
      className="flex flex-wrap gap-2"
    >
      {names.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={options[name]}
          onClick={() => onChange({ ...options, [name]: !options[name] })}
          className={`min-h-11 rounded-full border px-4 text-sm ${
            options[name]
              ? 'border-accent bg-accent-soft text-accent'
              : 'border-field-border text-foreground'
          }`}
        >
          {t(`calm.options.${name}`)}
        </button>
      ))}
    </div>
  )
}
