import { useId, type ReactNode } from 'react'
import { Link } from 'react-router'
import { toneClass, type Tone } from './tones'

type ColorCardProps = {
  to: string
  tone: Tone
  title: string
  /** Frase corta bajo el título. */
  summary?: string
  /** Dato al pie, p. ej. la duración. */
  meta?: string
  /** Icono grande de la esquina. */
  icon: ReactNode
  /** Acción independiente (nunca dentro del enlace). */
  action?: ReactNode
}

/** Tarjeta de contenido a todo color, para carruseles y colecciones. */
export function ColorCard({
  to,
  tone,
  title,
  summary,
  meta,
  icon,
  action,
}: ColorCardProps) {
  const titleId = useId()
  return (
    <div
      className={`${toneClass(tone)} block-tone pressable relative flex h-full overflow-hidden`}
    >
      <Link
        to={to}
        aria-labelledby={titleId}
        className="flex min-w-0 flex-1 flex-col gap-1 rounded-[inherit] p-4 outline-offset-[-4px]"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -bottom-5 opacity-15 [&_svg]:size-24"
        >
          {icon}
        </span>
        <span aria-hidden="true" className="mb-1 flex h-9 [&_svg]:size-9">
          {icon}
        </span>
        <span
          id={titleId}
          className="relative line-clamp-3 font-display text-lg leading-[1.15] wrap-anywhere hyphens-auto"
        >
          {title}
        </span>
        {summary ? (
          <span className="relative line-clamp-3 text-[13px] leading-snug">
            {summary}
          </span>
        ) : null}
        {meta ? (
          <span className="relative mt-auto pt-2">
            <span className="inline-flex h-7 items-center rounded-full bg-tone-paper px-2.5 font-display text-[13px] text-tone-deep tabular-nums">
              {meta}
            </span>
          </span>
        ) : null}
      </Link>
      {action ? <span className="absolute top-2 right-2">{action}</span> : null}
    </div>
  )
}
