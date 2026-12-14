import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SalesPage } from '@/pages/SalesPage'
import { ToastProvider } from '@/shared/ui'
import { renderWithSession } from '@/test/renderWithSession'
import { cleanup } from '@testing-library/react'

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
  telefono: null,
  activo: true,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
}

const inventory = {
  data: [
    {
      inventario_id: 11,
      tienda_id: 2,
      producto_id: 21,
      stock_actual: 5,
      stock_minimo: 1,
      status: 'NORMAL',
      producto: {
        producto_id: 21,
        nombre: 'Café',
        sku: 'SKU-21',
        codigo_barras: null,
        precio_venta: '1250.00',
        activo: true,
      },
      tienda: { tienda_id: 2, nombre: 'Casa Matriz' },
    },
  ],
  page: 1,
  limit: 100,
  total: 1,
  totalPages: 1,
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('SalesPage', () => {
  it('sends the selected store when an admin registers a sale', async () => {
    let submittedBody: unknown
    let inventoryStoreId: string | null = null
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith('/sales') && init?.method === 'POST') {
        submittedBody = JSON.parse(String(init.body))
        return jsonResponse(
          {
            venta_id: 42,
            cliente_id: null,
            tienda_id: 2,
            usuario_id: 1,
            fecha_venta: '2026-01-01T00:00:00.000Z',
            total: '1250.00',
          },
          201,
        )
      }
      if (url.pathname.endsWith('/sales')) {
        return jsonResponse({ data: [], page: 1, limit: 20, total: 0, totalPages: 0 })
      }
      if (url.pathname.endsWith('/customers')) {
        return jsonResponse({
          data: [],
          page: 1,
          limit: 100,
          total: 0,
          totalPages: 0,
        })
      }
      if (url.pathname.endsWith('/inventory')) {
        inventoryStoreId = url.searchParams.get('storeId')
        return jsonResponse(inventory)
      }
      return jsonResponse({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderWithSession(
      <ToastProvider>
        <SalesPage />
      </ToastProvider>,
      { role: 'ADMIN' },
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Nueva venta' }))
    await waitFor(() => expect(screen.getByLabelText('Producto 1')).toBeEnabled())
    fireEvent.change(screen.getByLabelText('Producto 1'), {
      target: { value: '21' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Revisar venta' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar venta' }))

    await waitFor(() => {
      expect(inventoryStoreId).toBe('2')
      expect(submittedBody).toEqual({
        storeId: 2,
        items: [{ productId: 21, quantity: 1 }],
      })
    })
  })

  it('creates a sale with customer and product quantities', async () => {
    let submittedBody: unknown
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith('/sales') && init?.method === 'POST') {
        submittedBody = JSON.parse(String(init.body))
        return jsonResponse(
          {
            venta_id: 41,
            cliente_id: 7,
            tienda_id: 2,
            usuario_id: 1,
            fecha_venta: '2026-01-01T00:00:00.000Z',
            total: '2500.00',
          },
          201,
        )
      }
      if (url.pathname.endsWith('/sales')) {
        return jsonResponse({ data: [], page: 1, limit: 20, total: 0, totalPages: 0 })
      }
      if (url.pathname.endsWith('/customers')) {
        return jsonResponse({
          data: [customer],
          page: 1,
          limit: 100,
          total: 1,
          totalPages: 1,
        })
      }
      if (url.pathname.endsWith('/inventory')) {
        return jsonResponse(inventory)
      }
      return jsonResponse({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderWithSession(
      <ToastProvider>
        <SalesPage />
      </ToastProvider>,
      { role: 'SELLER' },
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Nueva venta' }))
    await screen.findByRole('option', { name: /Camila Rojas/ })
    fireEvent.change(await screen.findByLabelText('Cliente (opcional)'), {
      target: { value: '7' },
    })
    fireEvent.change(await screen.findByLabelText('Producto 1'), {
      target: { value: '21' },
    })
    fireEvent.change(screen.getByLabelText('Cantidad'), {
      target: { value: '2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Revisar venta' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar venta' }))

    await waitFor(() => {
      expect(submittedBody).toEqual({
        customerId: 7,
        items: [{ productId: 21, quantity: 2 }],
      })
    })
    expect(
      await screen.findByText('Venta registrada correctamente.'),
    ).toBeInTheDocument()
  })

  it('shows stock conflict from backend without losing the sale form', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith('/sales') && init?.method === 'POST') {
        return jsonResponse(
          {
            error: {
              code: 'STOCK_INSUFFICIENT',
              message: 'Stock insuficiente para el producto Café.',
              details: [],
            },
          },
          409,
        )
      }
      if (url.pathname.endsWith('/sales')) {
        return jsonResponse({ data: [], page: 1, limit: 20, total: 0, totalPages: 0 })
      }
      if (url.pathname.endsWith('/customers')) {
        return jsonResponse({
          data: [customer],
          page: 1,
          limit: 100,
          total: 1,
          totalPages: 1,
        })
      }
      if (url.pathname.endsWith('/inventory')) {
        return jsonResponse(inventory)
      }
      return jsonResponse({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderWithSession(
      <ToastProvider>
        <SalesPage />
      </ToastProvider>,
      { role: 'SELLER' },
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Nueva venta' }))
    fireEvent.change(await screen.findByLabelText('Producto 1'), {
      target: { value: '21' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Revisar venta' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar venta' }))

    expect(
      await screen.findByText(/Stock insuficiente para el producto Café/),
    ).toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Nueva venta' })).toBeInTheDocument()
  })
})
