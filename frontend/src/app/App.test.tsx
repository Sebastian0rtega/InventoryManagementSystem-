import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/app/App'
import { Providers } from '@/app/Providers'
import { storesFixture } from '@/test/fixtures'
import { renderWithSession } from '@/test/renderWithSession'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('flujo de autenticación principal', () => {
  it('inicia sesión y entra al inventario', async () => {
    window.history.replaceState({}, '', '/login')
    sessionStorage.clear()
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const path = new URL(String(input)).pathname
      if (path.endsWith('/auth/login')) {
        return jsonResponse({ token: 'test-token' })
      }
      if (path.endsWith('/auth/me')) {
        return jsonResponse({
          usuario_id: 1,
          rol_id: 1,
          tienda_id: 1,
          email: 'demo@example.com',
          nombre: 'Demo',
          activo: true,
          created_at: '2026-01-01T00:00:00.000Z',
          updated_at: '2026-01-01T00:00:00.000Z',
          rol: { rol_id: 1, nombre_rol: 'ADMIN' },
        })
      }
      if (path.endsWith('/inventory')) {
        return jsonResponse({ data: [], page: 1, limit: 20, total: 0, totalPages: 0 })
      }
      if (path.endsWith('/products')) {
        return jsonResponse({ items: [], page: 1, limit: 100, total: 0 })
      }
      if (path.endsWith('/stores')) {
        return jsonResponse(storesFixture)
      }
      return jsonResponse({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <Providers>
        <App />
      </Providers>,
    )

    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'demo@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'valid-password' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(
      await screen.findByRole('heading', { name: 'Inventario' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByText('No hay resultados para estos filtros.'),
    ).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(sessionStorage.getItem('inventory.accessToken')).toBe('test-token')
  })

  it.each(['SELLER', 'WAREHOUSE'] as const)(
    'bloquea el acceso directo a /users para %s',
    async (role) => {
      renderWithSession(<App />, { role, path: '/users' })

      expect(
        await screen.findByRole('heading', { name: 'Acceso denegado' }),
      ).toBeInTheDocument()
    },
  )
})
