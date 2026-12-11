import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TransactionsPage } from '@/pages/TransactionsPage'
import { renderWithSession } from '@/test/renderWithSession'

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('sales workflow', () => {
  it('submits the selected product and lets the API choose the seller store', async () => {
    let postedBody: unknown
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        const url = new URL(String(input))
        if (url.pathname.endsWith('/sales') && init?.method === 'POST') {
          postedBody = JSON.parse(String(init.body))
          return jsonResponse(
            { venta_id: 5, cliente_id: null, tienda_id: 2, total: '3000.00' },
            201,
          )
        }
        if (url.pathname.endsWith('/sales')) {
          return jsonResponse({
            data: [],
            page: 1,
            limit: 10,
            total: 0,
            totalPages: 0,
          })
        }
        if (url.pathname.endsWith('/products')) {
          return jsonResponse({
            items: [{ producto_id: 11, nombre: 'Café', sku: 'CAF-11', activo: true }],
            page: 1,
            limit: 100,
            total: 1,
          })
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
        return jsonResponse({}, 404)
      },
    )
    vi.stubGlobal('fetch', fetchMock)

    renderWithSession(<TransactionsPage kind="sales" />, { role: 'SELLER' })

    fireEvent.click(screen.getByRole('button', { name: 'Nueva venta' }))
    const productSelect = await screen.findByLabelText('Producto')
    await screen.findByRole('option', { name: 'Café · CAF-11' })
    fireEvent.change(productSelect, { target: { value: '11' } })
    fireEvent.change(screen.getByLabelText('Cantidad'), {
      target: { value: '2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Agregar ítem' }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar venta' }))

    await waitFor(() => {
      expect(postedBody).toEqual({
        items: [{ productId: 11, quantity: 2 }],
      })
    })
    expect(await screen.findByText(/Venta #5 registrada/)).toBeInTheDocument()
  })
})
