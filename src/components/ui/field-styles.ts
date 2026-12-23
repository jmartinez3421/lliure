export type FieldSize = 'sm' | 'md'

/**
 * Base visual de los campos de formulario. Es la misma que usan `Select`,
 * `TextField` y `NumberInput` para que radio, borde, foco y hover coincidan.
 */
export const fieldBaseClassName = [
  'rounded-2xl border-2 border-field-border bg-surface text-foreground',
  'transition-colors hover:border-accent/60',
  'focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none',
  'placeholder:text-muted disabled:opacity-40',
].join(' ')

/** Base + tamaño de un campo de formulario de una línea. */
export function fieldClassName(
  controlSize: FieldSize = 'md',
  fullWidth = true,
): string {
  return [
    fieldBaseClassName,
    fullWidth ? 'w-full' : '',
    controlSize === 'sm'
      ? 'min-h-11 px-3 py-1.5 text-sm'
      : 'min-h-12 px-3.5 py-2 text-base',
  ]
    .filter(Boolean)
    .join(' ')
}
