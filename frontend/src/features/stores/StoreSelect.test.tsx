import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { StoreSelect } from '@/features/stores/StoreSelect'
import {
  readPersistedStoreId,
  writePersistedStoreId,
} from '@/features/stores/storeFilterStorage'
import { InventoryPage } from '@/pages/InventoryPage'
import { inventoryList, storesFixture } from '@/test/fixtures'
import { renderWithSession } from '@/test/renderWithSession'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  vi.unstubAllGlobals()
})

describe('StoreSelect', () => {
  it('loads store names from /api/stores and emits selected store ID', async () => {
    const onChange = vi.fn()
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = new URL(String(input))
        if (url.pathname.endsWith('/stores')) {
          return jsonResponse(storesFixture)
        }
        return jsonResponse({}, 404)
      }),
    )

    renderWithSession(
      <StoreSelect
        label="Tienda"
        value=""
        onChange={onChange}
        emptyOptionLabel="Todas"
      />,
    )

    expect(
      await screen.findByRole('option', { name: 'Sucursal Norte' }),
    ).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Tienda'), { target: { value: '3' } })
    expect(onChange).toHaveBeenCalledWith('3')
  })

  it('shows error message with retry when loading stores fails', async () => {
    let attempts = 0
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        attempts += 1
        if (attempts === 1) {
          return jsonResponse(
            {
              success: false,
              error: { code: 'INTERNAL_SERVER_ERROR', message: 'Error de red' },
            },
            500,
          )
        }
        return jsonResponse(storesFixture)
      }),
    )

    renderWithSession(<StoreSelect label="Tienda" value="" onChange={vi.fn()} />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudieron cargar las tiendas',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(
      await screen.findByRole('option', { name: 'Casa Matriz' }),
    ).toBeInTheDocument()
  })
})

describe('store filter persistence', () => {
  it('persists and restores selected store filter for ADMIN on InventoryPage', async () => {
    writePersistedStoreId(3)
    expect(readPersistedStoreId()).toBe(3)

    const requestedStoreIds: (string | null)[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = new URL(String(input))
        if (url.pathname.endsWith('/stores')) {
          return jsonResponse(storesFixture)
        }
        if (url.pathname.endsWith('/inventory')) {
          requestedStoreIds.push(url.searchParams.get('storeId'))
          return jsonResponse(inventoryList())
        }
        return jsonResponse({ items: [], page: 1, limit: 100, total: 0 })
      }),
    )

    renderWithSession(<InventoryPage />, { role: 'ADMIN', path: '/inventory' })

    const select = await screen.findByLabelText('Tienda')
    await screen.findByRole('option', { name: 'Sucursal Norte' })

    await waitFor(() => {
      expect(requestedStoreIds).toContain('3')
      expect(select).toHaveValue('3')
    })

    fireEvent.change(select, { target: { value: '' } })
    await waitFor(() => {
      expect(readPersistedStoreId()).toBeUndefined()
    })
  })
})
