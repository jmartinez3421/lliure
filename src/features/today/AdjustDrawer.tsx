import { Button, Modal, useOverlayState } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { THEME_IDS, type ThemeId } from '@/domain/recommendation/themes'

type AdjustDrawerProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  minutes?: number
  onMinutesChange: (minutes: number | undefined) => void
  focusTheme?: ThemeId
  onFocusThemeChange: (theme: ThemeId | undefined) => void
  onReset: () => void
  onRecalculate: () => void
  /** Resultado en vivo para el subtítulo; se omite si no hay rutina. */
  result?: { minutes: number; exercises: number }
}

const MINUTES = [5, 10, 15, 20]

/**
 * Hoja inferior para ajustar la recomendación del día: duración y zona se
 * aplican en vivo y la hoja se cierra sola al terminar, sin confirmaciones.
 */
export function AdjustDrawer({
  isOpen,
  onOpenChange,
  minutes,
  onMinutesChange,
  focusTheme,
  onFocusThemeChange,
  onReset,
  onRecalculate,
  result,
}: AdjustDrawerProps) {
  const { t } = useTranslation()
  const state = useOverlayState({ isOpen, onOpenChange })
  const hasAdjustments = minutes !== undefined || focusTheme !== undefined

  const textAction =
    'text-xs font-medium text-muted underline-offset-4 hover:underline'

  return (
    <Modal state={state}>
      <Modal.Backdrop>
        <Modal.Container placement="bottom" scroll="inside">
          <Modal.Dialog>
            <Modal.Header>
              <Modal.Heading>{t('today.adjust.title')}</Modal.Heading>
              <Modal.CloseTrigger aria-label={t('exercises.dialog.close')} />
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-4">
              <p className="text-xs text-muted">
                {t('today.adjust.appliedHint')}
                {result
                  ? ` · ${t('recommendation.minutes', {
                      count: result.minutes,
                    })} · ${t('recommendation.exercises', {
                      count: result.exercises,
                    })}`
                  : null}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {MINUTES.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={minutes === value}
                    onClick={() => onMinutesChange(value)}
                    className="chip-key"
                  >
                    {t('today.adjust.minutes', { count: value })}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {THEME_IDS.map((theme) => (
                  <button
                    key={theme}
                    type="button"
                    aria-pressed={focusTheme === theme}
                    onClick={() =>
                      onFocusThemeChange(
                        focusTheme === theme ? undefined : theme,
                      )
                    }
                    className="chip-key"
                  >
                    {t(`recommendation.theme.${theme}`)}
                  </button>
                ))}
              </div>

              <Button
                variant="primary"
                className="min-h-12 w-full rounded-2xl"
                onPress={() => onOpenChange(false)}
              >
                {t('today.adjust.done')}
              </Button>

              <div className="flex flex-col items-center gap-2">
                {hasAdjustments ? (
                  <button
                    type="button"
                    onClick={onReset}
                    className={textAction}
                  >
                    {t('today.adjust.reset')}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={onRecalculate}
                  className={textAction}
                >
                  {t('today.adjust.recalculate')}
                </button>
              </div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  )
}
