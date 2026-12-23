import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Exercise } from '@/domain/exercise/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localizeList } from '@/domain/shared/localized'
import { CheckIcon } from './icons'
import { toneClass, type Tone } from './tones'

type ListBlockProps = {
  title: string
  items: string[]
  ordered?: boolean
  tone?: Tone
  /** Marca de cada punto cuando no hay orden. */
  icon?: ReactNode
}

/** Bloque de lista (ordenada o no) con encabezado, compartido por la ficha y el diálogo. */
export function ListBlock({
  title,
  items,
  ordered,
  tone = 'mint',
  icon = <CheckIcon />,
}: ListBlockProps) {
  if (items.length === 0) return null
  const ListTag = ordered ? 'ol' : 'ul'
  return (
    <section className={`${toneClass(tone)} panel p-4`}>
      <h2 className="text-lg leading-tight">{title}</h2>
      <ListTag className="mt-3 flex flex-col gap-3 text-[15px] leading-snug">
        {items.map((item, index) => (
          <li key={item} className="flex gap-3">
            <span
              aria-hidden="true"
              className="flex size-7 shrink-0 items-center justify-center rounded-full bg-tone font-display text-sm text-tone-ink [&_svg]:size-4"
            >
              {ordered ? index + 1 : icon}
            </span>
            <span className="self-center">{item}</span>
          </li>
        ))}
      </ListTag>
    </section>
  )
}

type ExerciseInstructionsProps = {
  exercise: Exercise
  locale: SupportedLocale
}

/**
 * Instrucciones de un ejercicio (cómo se hace, señales, errores y cuándo parar).
 * Reutilizable en la ficha completa y en el diálogo desde un resumen de rutina.
 */
export function ExerciseInstructions({
  exercise,
  locale,
}: ExerciseInstructionsProps) {
  const { t } = useTranslation()
  return (
    <>
      <ListBlock
        title={t('exercises.detail.instructions')}
        items={localizeList(exercise.instructions, locale)}
        tone="glacier"
        ordered
      />
      <ListBlock
        title={t('exercises.detail.cues')}
        items={localizeList(exercise.cues, locale)}
      />
      <ListBlock
        title={t('exercises.detail.mistakes')}
        items={localizeList(exercise.commonMistakes, locale)}
        tone="amber"
        icon="!"
      />
      <ListBlock
        title={t('exercises.detail.stopSignals')}
        items={localizeList(exercise.stopSignals, locale)}
        tone="ember"
        icon="✕"
      />
    </>
  )
}
