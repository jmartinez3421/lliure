import { useId } from 'react'

type ChoiceChipsProps<T extends string | number> = {
  title: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

/** Elección única con aspecto de pastillas; por debajo son radios. */
export function ChoiceChips<T extends string | number>({
  title,
  options,
  value,
  onChange,
}: ChoiceChipsProps<T>) {
  const id = useId()
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-display text-lg">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className="chip-key">
            <input
              type="radio"
              name={id}
              className="sr-only"
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
