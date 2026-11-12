import { Modal, useOverlayState } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { DailyCheckIn } from '@/domain/session/types'
import { CheckInForm } from './CheckInForm'
import { CheckInSummary } from './CheckInSummary'

type CheckInButtonProps = {
  checkIn?: DailyCheckIn
  history?: DailyCheckIn[]
  availableMinutesDefault: number
  onSubmit: (checkIn: DailyCheckIn) => void
}

function SparkIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-5 w-5"
    >
      <path d="M12 3.5v3M12 17.5v3M4.5 12h3M16.5 12h3M6.7 6.7l2.1 2.1M15.2 15.2l2.1 2.1M17.3 6.7l-2.1 2.1M8.8 15.2l-2.1 2.1" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  )
}

/**
 * Check-in rápido como un único botón: abre una hoja con el formulario (o con
 * el resumen del día y su edición). Así Hoy no arrastra un formulario abierto.
 */
export function CheckInButton({
  checkIn,
  history,
  availableMinutesDefault,
  onSubmit,
}: CheckInButtonProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const state = useOverlayState({
    isOpen: open,
    onOpenChange: (next) => {
      setOpen(next)
      if (!next) setEditing(false)
    },
  })

  const showSummary = Boolean(checkIn) && !editing

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-left"
      >
        <span className="text-muted">
          <SparkIcon />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium">
            {checkIn ? t('today.checkIn.done') : t('today.checkIn.quick')}
          </span>
          {checkIn ? (
            <span className="mt-0.5 block truncate text-[12.5px] text-muted">
              {t('today.checkIn.body')}
            </span>
          ) : null}
        </span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-muted"
        >
          <path d="M9 5l7 7-7 7" />
        </svg>
      </button>

      <Modal state={state}>
        <Modal.Backdrop>
          <Modal.Container placement="bottom" scroll="inside">
            <Modal.Dialog>
              <Modal.Header>
                <Modal.Heading>
                  {showSummary
                    ? t('today.checkIn.title')
                    : t('today.checkIn.sheet')}
                </Modal.Heading>
                <Modal.CloseTrigger aria-label={t('exercises.dialog.close')} />
              </Modal.Header>
              <Modal.Body className="flex flex-col gap-4">
                {showSummary && checkIn ? (
                  <CheckInSummary
                    checkIn={checkIn}
                    history={history}
                    onEdit={() => setEditing(true)}
                  />
                ) : (
                  <CheckInForm
                    availableMinutesDefault={availableMinutesDefault}
                    initial={checkIn}
                    compact={!checkIn}
                    onSubmit={(next) => {
                      onSubmit(next)
                      setOpen(false)
                      setEditing(false)
                    }}
                    onCancel={() => {
                      if (editing) {
                        setEditing(false)
                      } else {
                        setOpen(false)
                      }
                    }}
                  />
                )}
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </>
  )
}
