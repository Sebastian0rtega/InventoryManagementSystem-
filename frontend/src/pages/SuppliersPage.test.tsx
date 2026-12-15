import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SuppliersPage } from '@/pages/SuppliersPage'
import { ToastProvider } from '@/shared/ui'
import { renderWithSession } from '@/test/renderWithSession'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('SuppliersPage', () => {
  it('creates a supplier from the admin form', async () => {
    let submittedBody: unknown
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith('/suppliers') && init?.method === 'POST') {
        submittedBody = JSON.parse(String(init.body))
        return jsonResponse(
          {
            proveedor_id: 7,
            nombre: 'Distribuidora Central',
            rut: '12345678-5',
            email: 'ventas@example.com',
            telefono: null,
            activo: true,
            created_at: '2026-01-01T00:00:00.000Z',
            updated_at: '2026-01-01T00:00:00.000Z',
          },
          201,
        )
      }
      if (url.pathname.endsWith('/suppliers')) {
        return jsonResponse({ data: [], page: 1, limit: 20, total: 0, totalPages: 0 })
      }
      return jsonResponse({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderWithSession(
      <ToastProvider>
        <SuppliersPage />
      </ToastProvider>,
      { role: 'ADMIN' },
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo proveedor' }))
    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Distribuidora Central' },
    })
    fireEvent.change(screen.getByLabelText('RUT'), {
      target: { value: '12345678-5' },
    })
    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'ventas@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crear proveedor' }))

    await waitFor(() => {
      expect(submittedBody).toEqual({
        nombre: 'Distribuidora Central',
        rut: '12345678-5',
        email: 'ventas@example.com',
      })
    })
  })
})
