import { useTranslation } from 'react-i18next'
import { BODY_REGIONS, type BodyRegion } from '@/domain/shared/taxonomy'

/**
 * Mapa corporal esquemático y accesible. Es una cuadrícula de botones con
 * etiqueta textual (no depende de forma ni color) operable por teclado y lector
 * de pantalla, siempre acompañada de la lista de zonas seleccionadas. No hay
 * imagen: el texto es la fuente de verdad.
 */

type BodyMapProps = {
  label: string
  selected: BodyRegion[]
  onToggle: (region: BodyRegion, selected: boolean) => void
  tone?: 'default' | 'danger'
}

export function BodyMap({
  label,
  selected,
  onToggle,
  tone = 'default',
}: BodyMapProps) {
  const { t } = useTranslation()
  const selectedClass =
    tone === 'danger'
      ? 'border-danger bg-danger-soft text-danger'
      : 'border-accent bg-accent-soft text-accent'

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium">{label}</legend>
      <div role="group" aria-label={label} className="grid grid-cols-2 gap-2">
        {BODY_REGIONS.map((region) => {
          const isSelected = selected.includes(region)
          return (
            <button
              key={region}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggle(region, !isSelected)}
              className={[
                'min-h-11 rounded-md border px-3 py-2 text-left text-sm transition-colors',
                isSelected ? selectedClass : 'border-field-border text-muted',
              ].join(' ')}
            >
              {t(`enums.regions.${region}`)}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

type RegionLevelsProps = {
  id: string
  label: string
  value: Partial<Record<BodyRegion, number>>
  onChange: (value: Partial<Record<BodyRegion, number>>) => void
  max?: number
}

/**
 * Selección de zonas con intensidad (0–max) por zona. Usa el `BodyMap` para
 * elegir y muestra una lista textual con un control por zona seleccionada.
 */
export function RegionLevels({
  id,
  label,
  value,
  onChange,
  max = 5,
}: RegionLevelsProps) {
  const { t } = useTranslation()
  const selected = Object.keys(value) as BodyRegion[]

  function toggle(region: BodyRegion, on: boolean) {
    const next = { ...value }
    if (on) next[region] = next[region] ?? 3
    else delete next[region]
    onChange(next)
  }

  function setLevel(region: BodyRegion, level: number) {
    onChange({ ...value, [region]: level })
  }

  return (
    <div className="flex flex-col gap-2">
      <BodyMap label={label} selected={selected} onToggle={toggle} />
      {selected.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {selected.map((region) => (
            <li
              key={region}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <label htmlFor={`${id}-${region}`}>
                {t(`enums.regions.${region}`)}
              </label>
              <span className="flex items-center gap-2">
                <input
                  id={`${id}-${region}`}
                  type="range"
                  min={0}
                  max={max}
                  step={1}
                  value={value[region] ?? 0}
                  onChange={(event) =>
                    setLevel(region, Number(event.target.value))
                  }
                  style={{ accentColor: 'var(--accent)' }}
                />
                <span className="w-4 tabular-nums text-muted">
                  {value[region] ?? 0}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
