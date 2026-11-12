import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { fieldClassName, type FieldSize } from './field-styles'

type FieldLayout = {
  /** `sm` para filas densas; `md` para formularios. */
  controlSize?: FieldSize
  /** Ocupa el ancho disponible (por defecto). `false` para ancho propio. */
  fullWidth?: boolean
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & FieldLayout

/** Input de texto, búsqueda, fecha, hora o número con el estilo común. */
export function TextField({
  className = '',
  controlSize = 'md',
  fullWidth = true,
  ...props
}: TextFieldProps) {
  return (
    <input
      {...props}
      className={[fieldClassName(controlSize, fullWidth), className]
        .filter(Boolean)
        .join(' ')}
    />
  )
}

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & FieldLayout

/** Área de texto multilínea con el mismo estilo que `TextField`. */
export function TextArea({
  className = '',
  controlSize = 'md',
  fullWidth = true,
  ...props
}: TextAreaProps) {
  return (
    <textarea
      {...props}
      className={[fieldClassName(controlSize, fullWidth), className]
        .filter(Boolean)
        .join(' ')}
    />
  )
}
