import { Modal, useOverlayState } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import { ExerciseDemo } from '@/components/mascot/ExerciseDemo'
import { ExerciseInstructions } from '@/components/ui/ExerciseInstructions'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'

type ExerciseInstructionsDialogProps = {
  /** Ejercicio a mostrar; `null` mantiene el diálogo cerrado. */
  exerciseId: string | null
  onClose: () => void
}

/**
 * Diálogo con las instrucciones de un ejercicio. Se abre al pulsar un ejercicio
 * en el resumen de una rutina (Hoy, detalle de rutina…) sin salir de la pantalla.
 */
export function ExerciseInstructionsDialog({
  exerciseId,
  onClose,
}: ExerciseInstructionsDialogProps) {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const state = useOverlayState({
    isOpen: exerciseId !== null,
    onOpenChange: (open) => {
      if (!open) onClose()
    },
  })
  const { byId } = useExerciseCatalog()
  const exercise = exerciseId ? byId.get(exerciseId) : undefined

  return (
    <Modal state={state}>
      <Modal.Backdrop>
        <Modal.Container placement="bottom" scroll="inside">
          <Modal.Dialog>
            {exercise ? (
              <>
                <Modal.Header>
                  <Modal.Heading>
                    {localize(exercise.name, locale)}
                  </Modal.Heading>
                  <Modal.CloseTrigger
                    aria-label={t('exercises.dialog.close')}
                  />
                </Modal.Header>
                <Modal.Body className="flex flex-col gap-4">
                  <ExerciseDemo exercise={exercise} className="h-52" />
                  <p className="text-sm text-muted">
                    {localize(exercise.summary, locale)}
                  </p>
                  <ExerciseInstructions exercise={exercise} locale={locale} />
                </Modal.Body>
              </>
            ) : null}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  )
}
