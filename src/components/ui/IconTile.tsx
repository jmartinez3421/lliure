import type { ReactNode } from 'react'
import { toneClass, type Tone } from './tones'

type IconTileProps = {
  tone: Tone
  children: ReactNode
  /** `lg` para cabeceras y pasos; `md` en filas. */
  size?: 'md' | 'lg'
}

/** Ficha de color con un icono dentro, para reconocer algo de un vistazo. */
export function IconTile({ tone, children, size = 'md' }: IconTileProps) {
  return (
    <span
      aria-hidden="true"
      className={[
        toneClass(tone),
        'flex shrink-0 items-center justify-center bg-tone text-tone-ink shadow-[0_3px_0_0_var(--tone-edge)]',
        size === 'lg'
          ? 'size-13 rounded-[1.1rem] [&_svg]:size-7'
          : 'size-11 rounded-2xl [&_svg]:size-6',
      ].join(' ')}
    >
      {children}
    </span>
  )
}
