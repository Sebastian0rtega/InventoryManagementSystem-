import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CategoriesPage } from '@/pages/CategoriesPage'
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

describe('CategoriesPage', () => {
  it('creates a category', async () => {
    let submittedBody: unknown
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith('/categories') && init?.method === 'POST') {
        submittedBody = JSON.parse(String(init.body))
        return jsonResponse(
          {
            categoria_id: 3,
            nombre: 'Bebidas',
            created_at: '2026-01-01T00:00:00.000Z',
            updated_at: '2026-01-01T00:00:00.000Z',
          },
          201,
        )
      }
      if (url.pathname.endsWith('/categories')) {
        return jsonResponse([])
      }
      return jsonResponse({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderWithSession(
      <ToastProvider>
        <CategoriesPage />
      </ToastProvider>,
      { role: 'ADMIN' },
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Nueva categoría' }))
    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Bebidas' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crear categoría' }))

    await waitFor(() => {
      expect(submittedBody).toEqual({ nombre: 'Bebidas' })
    })
  })
})
