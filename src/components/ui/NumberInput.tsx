import { useState, type InputHTMLAttributes } from 'react'
import { fieldClassName, type FieldSize } from './field-styles'

type NumberInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'onChange' | 'min' | 'max' | 'step'
> & {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  controlSize?: FieldSize
  fullWidth?: boolean
}

/**
 * Input numérico controlado que permite **vaciar** el campo para escribir un
 * valor nuevo (p. ej. pasar de 2 a 5 borrando el 2).
 *
 * Un `<input type="number">` con `value={numero}` no deja borrar: al quedar
 * vacío se hace `Number('') === 0` y vuelve a pintar un `0`. Aquí se mantiene un
 * borrador de texto que sí puede estar vacío; solo se propaga a `onChange` lo que
 * es un número parseable y, al salir del campo, se vuelve a pintar el valor
 * externo (ya recortado por el padre con `min`/`max`). El borrador se sincroniza
 * con el valor externo mientras no se está editando.
 *
 * Comparte el estilo de `TextField` y `Select` (`fieldClassName`).
 */
export function NumberInput({
  value,
  onChange,
  min,
  max,
  step,
  onFocus,
  onBlur,
  className = '',
  controlSize = 'md',
  fullWidth = true,
  ...rest
}: NumberInputProps) {
  const [draft, setDraft] = useState(() => String(value))
  const [prevValue, setPrevValue] = useState(value)
  const [editing, setEditing] = useState(false)

  // Ajusta el borrador si el valor externo cambia (p. ej. el padre recorta con
  // min/max) y no se está editando. Patrón de React para derivar estado de una
  // prop sin un efecto.
  if (!editing && value !== prevValue) {
    setPrevValue(value)
    setDraft(String(value))
  }

  return (
    <input
      {...rest}
      type="number"
      inputMode="decimal"
      min={min}
      max={max}
      step={step}
      value={draft}
      onFocus={(event) => {
        setEditing(true)
        onFocus?.(event)
      }}
      onBlur={(event) => {
        setEditing(false)
        setPrevValue(value)
        setDraft(String(value))
        onBlur?.(event)
      }}
      onChange={(event) => {
        const next = event.target.value
        setDraft(next)
        if (next.trim() === '') return
        const parsed = Number(next)
        if (Number.isFinite(parsed)) onChange(parsed)
      }}
      className={[fieldClassName(controlSize, fullWidth), className]
        .filter(Boolean)
        .join(' ')}
    />
  )
}
