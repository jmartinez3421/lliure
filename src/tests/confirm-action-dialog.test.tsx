import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/app/i18n'
import { ConfirmActionDialog } from '@/components/ui/ConfirmActionDialog'

function Harness({
  onConfirm,
  status,
}: {
  onConfirm: () => void
  status?: 'danger' | 'warning'
}) {
  const [open, setOpen] = useState(true)
  return (
    <ConfirmActionDialog
      isOpen={open}
      onOpenChange={setOpen}
      title="¿Eliminar la rutina?"
      message="Se eliminará la rutina. Las sesiones ya registradas no cambian."
      status={status}
      onConfirm={onConfirm}
    />
  )
}

describe('confirm action dialog', () => {
  it('shows the shared title and message in a centered alert dialog', async () => {
    await i18n.changeLanguage('es')
    render(<Harness onConfirm={() => undefined} />)

    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('¿Eliminar la rutina?')
    expect(dialog).toHaveTextContent(/sesiones ya registradas no cambian/i)
    expect(dialog).toHaveAttribute('data-placement', 'center')
  })

  it('runs the deletion and closes when confirming', async () => {
    await i18n.changeLanguage('es')
    const onConfirm = vi.fn()
    render(<Harness onConfirm={onConfirm} />)

    await screen.findByRole('alertdialog')
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  it('closes without deleting when cancelling', async () => {
    await i18n.changeLanguage('es')
    const onConfirm = vi.fn()
    render(<Harness onConfirm={onConfirm} />)

    await screen.findByRole('alertdialog')
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(onConfirm).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  it('uses the warning status for exits that discard progress', async () => {
    await i18n.changeLanguage('es')
    render(<Harness onConfirm={() => undefined} status="warning" />)

    const dialog = await screen.findByRole('alertdialog')
    expect(dialog.querySelector('[data-slot="alert-dialog-icon"]')).toHaveClass(
      'alert-dialog__icon--warning',
    )
  })
})
