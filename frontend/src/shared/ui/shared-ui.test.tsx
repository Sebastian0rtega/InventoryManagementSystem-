import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Modal } from './Modal'
import { Pagination } from './Pagination'
import { Table } from './Table'
import { ToastProvider } from './ToastProvider'
import { useToast } from './toastContext'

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
