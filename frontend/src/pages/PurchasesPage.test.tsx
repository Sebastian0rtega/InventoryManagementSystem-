import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PurchasesPage } from '@/pages/PurchasesPage'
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

describe('PurchasesPage', () => {
  it('registers a purchase with supplier, document and product line', async () => {
    let submittedBody: unknown
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith('/purchases') && init?.method === 'POST') {
        submittedBody = JSON.parse(String(init.body))
        return jsonResponse(
          {
            compra_id: 42,
            proveedor_id: 7,
            tienda_id: 2,
            tipo_documento: 'FACTURA',
            numero_documento: 'F-100',
            metodo_pago: 'TRANSFERENCIA',
            total: '25000.00',
          },
          201,
        )
      }
      if (url.pathname.endsWith('/purchases')) {
        return jsonResponse({ data: [], page: 1, limit: 20, total: 0, totalPages: 0 })
      }
      if (url.pathname.endsWith('/suppliers')) {
        return jsonResponse({
          data: [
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
          ],
          page: 1,
          limit: 100,
          total: 1,
          totalPages: 1,
        })
      }
      if (url.pathname.endsWith('/products')) {
        return jsonResponse({
          items: [{ producto_id: 21, nombre: 'Café', sku: 'SKU-21', activo: true }],
          page: 1,
          limit: 100,
          total: 1,
        })
      }
      return jsonResponse({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderWithSession(
      <ToastProvider>
        <PurchasesPage />
      </ToastProvider>,
      { role: 'ADMIN' },
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Nueva compra' }))
    fireEvent.change(screen.getByLabelText('Proveedor'), {
      target: { value: '7' },
    })
    fireEvent.change(screen.getByLabelText('Número de documento'), {
      target: { value: 'F-100' },
    })
    await screen.findByRole('option', { name: /Café/ })
    fireEvent.change(screen.getByLabelText('Producto 1'), {
      target: { value: '21' },
    })
    fireEvent.change(screen.getByLabelText('Costo unitario'), {
      target: { value: '25000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Registrar compra' }))

    await waitFor(() => {
      expect(submittedBody).toEqual({
        supplierId: 7,
        storeId: 2,
        documentType: 'FACTURA',
        documentNumber: 'F-100',
        paymentMethod: 'TRANSFERENCIA',
        items: [{ productId: 21, quantity: 1, unitCost: 25000 }],
      })
    })
  })
})
