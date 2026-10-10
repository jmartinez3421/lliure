import { useTranslation } from 'react-i18next'
import type { Exercise } from '@/domain/exercise/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localizeList } from '@/domain/shared/localized'

type ListBlockProps = {
  title: string
  items: string[]
  ordered?: boolean
}

/** Bloque de lista (ordenada o no) con encabezado, compartido por la ficha y el diálogo. */
export function ListBlock({ title, items, ordered }: ListBlockProps) {
  if (items.length === 0) return null
  const ListTag = ordered ? 'ol' : 'ul'
  return (
    <div>
      <h2 className="text-sm font-medium">{title}</h2>
      <ListTag
        className={`mt-1 pl-5 text-sm text-muted ${ordered ? 'list-decimal' : 'list-disc'}`}
      >
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ListTag>
    </div>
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
        ordered
      />
      <ListBlock
        title={t('exercises.detail.cues')}
        items={localizeList(exercise.cues, locale)}
      />
      <ListBlock
        title={t('exercises.detail.mistakes')}
        items={localizeList(exercise.commonMistakes, locale)}
      />
      <ListBlock
        title={t('exercises.detail.stopSignals')}
        items={localizeList(exercise.stopSignals, locale)}
      />
    </>
  )
}
