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
      <legend className="mb-2 text-sm font-medium">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center rounded-full border border-field-border px-4 text-sm has-checked:border-accent has-checked:bg-accent-soft has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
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
