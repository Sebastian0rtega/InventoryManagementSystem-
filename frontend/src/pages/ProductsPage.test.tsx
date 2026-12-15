import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ProductsPage } from '@/pages/ProductsPage'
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

describe('ProductsPage', () => {
  it('creates a product with category and prices', async () => {
    let submittedBody: unknown
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith('/products') && init?.method === 'POST') {
        submittedBody = JSON.parse(String(init.body))
        return jsonResponse(
          {
            producto_id: 21,
            categoria_id: 3,
            sku: 'BEB-001',
            nombre: 'Agua mineral',
            codigo_barras: null,
            descripcion: null,
            precio_compra: '500.00',
            precio_venta: '900.00',
            activo: true,
          },
          201,
        )
      }
      if (url.pathname.endsWith('/products')) {
        return jsonResponse({ items: [], page: 1, limit: 20, total: 0 })
      }
      if (url.pathname.endsWith('/categories')) {
        return jsonResponse([
          {
            categoria_id: 3,
            nombre: 'Bebidas',
            created_at: '2026-01-01T00:00:00.000Z',
            updated_at: '2026-01-01T00:00:00.000Z',
          },
        ])
      }
      return jsonResponse({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderWithSession(
      <ToastProvider>
        <ProductsPage />
      </ToastProvider>,
      { role: 'ADMIN' },
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo producto' }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText('Categoría'), {
      target: { value: '3' },
    })
    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Agua mineral' },
    })
    fireEvent.change(screen.getByLabelText('SKU'), {
      target: { value: 'BEB-001' },
    })
    fireEvent.change(screen.getByLabelText('Precio de compra'), {
      target: { value: '500' },
    })
    fireEvent.change(screen.getByLabelText('Precio de venta'), {
      target: { value: '900' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crear producto' }))

    await waitFor(() => {
      expect(submittedBody).toEqual({
        categoryId: 3,
        sku: 'BEB-001',
        barcode: null,
        name: 'Agua mineral',
        description: null,
        purchasePrice: 500,
        salePrice: 900,
        active: true,
      })
    })
  })
})
