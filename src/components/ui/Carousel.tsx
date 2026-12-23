import { Children, type ReactNode } from 'react'
import { SectionHeading } from './SectionHeading'

type CarouselProps = {
  title: string
  action?: ReactNode
  children: ReactNode
  /** Ancho de cada tarjeta. */
  itemClassName?: string
}

/** Colección que se desliza en horizontal; la última asoma para invitar. */
export function Carousel({
  title,
  action,
  children,
  itemClassName = 'w-[40vw] max-w-44',
}: CarouselProps) {
  return (
    <section className="flex flex-col gap-1">
      <SectionHeading action={action}>{title}</SectionHeading>
      <ul className="carousel">
        {Children.map(children, (child) => (
          <li className={itemClassName}>{child}</li>
        ))}
      </ul>
    </section>
  )
}
