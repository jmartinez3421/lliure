import { useTranslation } from 'react-i18next'
import { exercisesById } from '@/content'
import type { RoutineExerciseItem } from '@/domain/routine/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { formatPrescription } from '@/lib/prescription'

type ExerciseListProps = {
  items: RoutineExerciseItem[]
  /** Muestra el resumen del ejercicio bajo el nombre (hoja de detalle). */
  showSummary?: boolean
  onOpenExercise: (exerciseId: string) => void
}

/**
 * Filas de ejercicios de una rutina. La comparten la tarjeta de Hoy (compacta)
 * y la hoja de detalle (con resumen), para no duplicar la resolución de
 * nombres ni el formato de la dosis.
 */
export function ExerciseList({
  items,
  showSummary = false,
  onOpenExercise,
}: ExerciseListProps) {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale

  return (
    <ul className="flex flex-col divide-y divide-border">
      {items.map((item) => {
        const exercise = exercisesById.get(item.exerciseId)
        const name = exercise
          ? localize(exercise.name, locale)
          : item.exerciseId
        return (
          <li
            key={item.exerciseId}
            className="flex items-start justify-between gap-3 py-2.5 text-sm"
          >
            <span className="min-w-0">
              {exercise ? (
                <button
                  type="button"
                  onClick={() => onOpenExercise(item.exerciseId)}
                  aria-label={t('exercises.dialog.open', { name })}
                  className="block max-w-full truncate text-left underline decoration-border decoration-dotted underline-offset-2"
                >
                  {name}
                </button>
              ) : (
                <span className="block truncate">{name}</span>
              )}
              {exercise && showSummary ? (
                <span className="block truncate text-xs text-muted">
                  {localize(exercise.summary, locale)}
                </span>
              ) : null}
            </span>
            <span className="shrink-0 text-xs text-muted">
              {formatPrescription(item.prescription, t)}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
