import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Modal } from './Modal'
import { Pagination } from './Pagination'
import { Table } from './Table'
import { ToastProvider } from './ToastProvider'
import { useToast } from './toastContext'

afterEach(cleanup)

describe('shared UI', () => {
  it('renders a table and empty state', () => {
    const { rerender } = render(
      <Table
        caption="Usuarios"
        rows={[]}
        getRowKey={(row: { id: number }) => row.id}
        columns={[
          {
            key: 'name',
            header: 'Nombre',
            render: (row: { id: number; name: string }) => row.name,
          },
        ]}
        emptyMessage="Sin usuarios."
      />,
    )

    expect(screen.getByText('Sin usuarios.')).toBeInTheDocument()

    rerender(
      <Table
        rows={[{ id: 1, name: 'Ana' }]}
        getRowKey={(row) => row.id}
        columns={[
          {
            key: 'name',
            header: 'Nombre',
            render: (row) => row.name,
          },
        ]}
      />,
    )

    expect(screen.getByRole('cell', { name: 'Ana' })).toBeInTheDocument()
  })

  it('changes pages through pagination controls', () => {
    const onPageChange = vi.fn()
    render(<Pagination page={2} totalPages={4} onPageChange={onPageChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

    expect(onPageChange).toHaveBeenNthCalledWith(1, 1)
    expect(onPageChange).toHaveBeenNthCalledWith(2, 3)
  })

  it('opens a modal and closes it from the close control', () => {
    const onClose = vi.fn()
    render(
      <Modal open title="Confirmar operación" onClose={onClose}>
        <p>Contenido</p>
      </Modal>,
    )

    expect(
      screen.getByRole('dialog', { name: 'Confirmar operación' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('moves focus into the modal, traps keyboard focus, and restores focus on Escape', () => {
    function ModalExample() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Abrir modal
          </button>
          <Modal open={open} title="Diálogo" onClose={() => setOpen(false)}>
            <button type="button">Guardar</button>
          </Modal>
        </>
      )
    }

    render(<ModalExample />)
    const trigger = screen.getByRole('button', { name: 'Abrir modal' })
    trigger.focus()
    fireEvent.click(trigger)
    const closeButton = screen.getByRole('button', { name: 'Cerrar' })
    const saveButton = screen.getByRole('button', { name: 'Guardar' })

    expect(closeButton).toHaveFocus()
    fireEvent.keyDown(closeButton, { key: 'Tab', shiftKey: true })
    expect(saveButton).toHaveFocus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('shows notifications through the toast provider', () => {
    function Trigger() {
      const { showToast } = useToast()
      return (
        <button type="button" onClick={() => showToast('Guardado', 'success')}>
          Mostrar
        </button>
      )
    }

    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar' }))
    expect(screen.getByText('Guardado')).toBeInTheDocument()
  })
})
