import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CustomersPage } from '@/pages/CustomersPage'
import { ToastProvider } from '@/shared/ui'
import { renderWithSession } from '@/test/renderWithSession'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const customer = {
  cliente_id: 7,
  nombre: 'Camila Rojas',
  rut: '12345678-5',
  email: 'camila@example.com',
  telefono: '+56912345678',
  activo: true,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('CustomersPage', () => {
  it('creates a customer and refreshes the list', async () => {
    let submittedBody: unknown
    let created = false
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith('/customers') && init?.method === 'POST') {
        submittedBody = JSON.parse(String(init.body))
        created = true
        return jsonResponse(customer, 201)
      }
      if (url.pathname.endsWith('/customers')) {
        return jsonResponse({
          data: created ? [customer] : [],
          page: 1,
          limit: 20,
          total: created ? 1 : 0,
          totalPages: created ? 1 : 0,
        })
      }
      return jsonResponse({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderWithSession(
      <ToastProvider>
        <CustomersPage />
      </ToastProvider>,
      { role: 'SELLER' },
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo cliente' }))
    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Camila Rojas' },
    })
    fireEvent.change(screen.getByLabelText('RUT'), {
      target: { value: '12345678-5' },
    })
    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'camila@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Teléfono (opcional)'), {
      target: { value: '+56912345678' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crear cliente' }))

    await waitFor(() => {
      expect(submittedBody).toEqual({
        nombre: 'Camila Rojas',
        rut: '12345678-5',
        email: 'camila@example.com',
        telefono: '+56912345678',
      })
    })
    expect(await screen.findByText('Camila Rojas')).toBeInTheDocument()
    expect(screen.getByText('Cliente creado correctamente.')).toBeInTheDocument()
  })

  it('does not expose deactivation to seller users', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          data: [customer],
          page: 1,
          limit: 20,
          total: 1,
          totalPages: 1,
        }),
      ),
    )

    renderWithSession(
      <ToastProvider>
        <CustomersPage />
      </ToastProvider>,
      { role: 'SELLER' },
    )

    expect(await screen.findByText('Camila Rojas')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Desactivar' })).not.toBeInTheDocument()
  })
})
