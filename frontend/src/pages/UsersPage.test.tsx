import { axe } from 'jest-axe'
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ManagedUser } from '@/features/users/types'
import { UsersPage } from '@/pages/UsersPage'
import { ToastProvider } from '@/shared/ui'
import { storesFixture } from '@/test/fixtures'
import { renderWithSession } from '@/test/renderWithSession'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const adminUser: ManagedUser = {
  usuario_id: 1,
  rol_id: 1,
  tienda_id: 1,
  email: 'admin@example.com',
  nombre: 'Admin Demo',
  activo: true,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
  rol: { rol_id: 1, nombre_rol: 'ADMIN' },
  tienda: { tienda_id: 1, nombre: 'Casa Matriz' },
}

const sellerUser: ManagedUser = {
  usuario_id: 2,
  rol_id: 2,
  tienda_id: 1,
  email: 'vendedor@example.com',
  nombre: 'Ana Ventas',
  activo: true,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
  rol: { rol_id: 2, nombre_rol: 'SELLER' },
  tienda: { tienda_id: 1, nombre: 'Casa Matriz' },
}

const inactiveWarehouseUser: ManagedUser = {
  usuario_id: 3,
  rol_id: 3,
  tienda_id: 2,
  email: 'bodega@example.com',
  nombre: 'Luis Bodega',
  activo: false,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
  rol: { rol_id: 3, nombre_rol: 'WAREHOUSE' },
  tienda: { tienda_id: 2, nombre: 'Sucursal Norte' },
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('UsersPage', () => {
  it('lists users with pagination, disables self deactivation, and passes axe', async () => {
    const requestedPages: string[] = []
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith('/stores')) {
        return jsonResponse(storesFixture)
      }
      if (url.pathname.endsWith('/users')) {
        const page = url.searchParams.get('page') ?? '1'
        requestedPages.push(page)
        return jsonResponse({
          items: page === '1' ? [adminUser, sellerUser] : [inactiveWarehouseUser],
          page: Number(page),
          pageSize: 10,
          total: 12,
        })
      }
      return jsonResponse({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    const { container } = renderWithSession(
      <ToastProvider>
        <UsersPage />
      </ToastProvider>,
      { role: 'ADMIN' },
    )

    expect(await screen.findByText('Ana Ventas')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1–10 de 12 usuarios.')).toBeInTheDocument()
    expect(screen.getByText('(Tú)')).toBeInTheDocument()

    const ownRow = screen.getByRole('row', { name: /Admin Demo/ })
    expect(within(ownRow).getByRole('button', { name: 'Desactivar' })).toBeDisabled()

    const axeResults = await axe(container)
    expect(axeResults.violations).toEqual([])

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(await screen.findByText('Luis Bodega')).toBeInTheDocument()
    expect(screen.getByText('Sucursal Norte')).toBeInTheDocument()
    expect(requestedPages).toEqual(['1', '2'])
  })

  it('validates and creates a new user', async () => {
    let submittedBody: unknown
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith('/users') && init?.method === 'POST') {
        submittedBody = JSON.parse(String(init.body))
        return jsonResponse(sellerUser, 201)
      }
      if (url.pathname.endsWith('/stores')) {
        return jsonResponse(storesFixture)
      }
      if (url.pathname.endsWith('/users')) {
        return jsonResponse({ items: [], page: 1, pageSize: 10, total: 0 })
      }
      return jsonResponse({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderWithSession(
      <ToastProvider>
        <UsersPage />
      </ToastProvider>,
      { role: 'ADMIN' },
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo usuario' }))
    const dialog = await screen.findByRole('dialog', { name: 'Nuevo usuario' })

    fireEvent.change(within(dialog).getByLabelText('Nombre'), {
      target: { value: 'Carla López' },
    })
    fireEvent.change(within(dialog).getByLabelText('Correo electrónico'), {
      target: { value: 'Carla@Example.com' },
    })
    fireEvent.change(within(dialog).getByLabelText('Rol'), {
      target: { value: 'WAREHOUSE' },
    })
    await within(dialog).findByRole('option', { name: 'Casa Matriz' })
    fireEvent.change(within(dialog).getByLabelText('Tienda (opcional)'), {
      target: { value: '2' },
    })
    fireEvent.change(within(dialog).getByLabelText('Contraseña'), {
      target: { value: 'secret123' },
    })
    fireEvent.change(within(dialog).getByLabelText('Confirmar contraseña'), {
      target: { value: 'otra123' },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Crear usuario' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Las contraseñas no coinciden.',
    )

    fireEvent.change(within(dialog).getByLabelText('Confirmar contraseña'), {
      target: { value: 'secret123' },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Crear usuario' }))

    await waitFor(() => {
      expect(submittedBody).toEqual({
        nombre: 'Carla López',
        email: 'carla@example.com',
        password: 'secret123',
        rol: 'WAREHOUSE',
        tienda_id: 2,
      })
    })
    expect(await screen.findByText('Usuario creado correctamente.')).toBeInTheDocument()
  })

  it('edits user details, changes password, and toggles active status', async () => {
    const requests: { method: string; path: string; body: unknown }[] = []
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      const method = init?.method ?? 'GET'
      if (method === 'PATCH') {
        const body = JSON.parse(String(init?.body))
        requests.push({ method, path: url.pathname, body })
        return jsonResponse({ ...sellerUser, ...body })
      }
      if (url.pathname.endsWith('/stores')) {
        return jsonResponse(storesFixture)
      }
      if (url.pathname.endsWith('/users')) {
        return jsonResponse({
          items: [sellerUser, inactiveWarehouseUser],
          page: 1,
          pageSize: 10,
          total: 2,
        })
      }
      return jsonResponse({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderWithSession(
      <ToastProvider>
        <UsersPage />
      </ToastProvider>,
      { role: 'ADMIN' },
    )

    const sellerRow = await screen.findByRole('row', { name: /Ana Ventas/ })
    fireEvent.click(within(sellerRow).getByRole('button', { name: 'Editar' }))
    const editDialog = await screen.findByRole('dialog', { name: 'Editar usuario' })
    fireEvent.change(within(editDialog).getByLabelText('Rol'), {
      target: { value: 'ADMIN' },
    })
    fireEvent.click(within(editDialog).getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => {
      expect(requests).toContainEqual({
        method: 'PATCH',
        path: '/api/users/2',
        body: {
          nombre: 'Ana Ventas',
          email: 'vendedor@example.com',
          rol: 'ADMIN',
          tienda_id: 1,
        },
      })
    })

    const updatedSellerRow = await screen.findByRole('row', { name: /Ana Ventas/ })
    fireEvent.click(
      within(updatedSellerRow).getByRole('button', { name: 'Contraseña' }),
    )
    const passwordDialog = await screen.findByRole('dialog', {
      name: 'Cambiar contraseña',
    })
    fireEvent.change(within(passwordDialog).getByLabelText('Nueva contraseña'), {
      target: { value: '123' },
    })
    fireEvent.change(
      within(passwordDialog).getByLabelText('Confirmar nueva contraseña'),
      { target: { value: '123' } },
    )
    fireEvent.click(
      within(passwordDialog).getByRole('button', { name: 'Actualizar contraseña' }),
    )
    expect(await within(passwordDialog).findByRole('alert')).toHaveTextContent(
      'La contraseña debe tener al menos 6 caracteres.',
    )

    fireEvent.change(within(passwordDialog).getByLabelText('Nueva contraseña'), {
      target: { value: 'nuevaClave9' },
    })
    fireEvent.change(
      within(passwordDialog).getByLabelText('Confirmar nueva contraseña'),
      { target: { value: 'nuevaClave9' } },
    )
    fireEvent.click(
      within(passwordDialog).getByRole('button', { name: 'Actualizar contraseña' }),
    )
    await waitFor(() => {
      expect(requests).toContainEqual({
        method: 'PATCH',
        path: '/api/users/2',
        body: { password: 'nuevaClave9' },
      })
    })

    fireEvent.click(
      within(updatedSellerRow).getByRole('button', { name: 'Desactivar' }),
    )
    const deactivateDialog = await screen.findByRole('dialog', {
      name: 'Desactivar usuario',
    })
    fireEvent.click(
      within(deactivateDialog).getByRole('button', { name: 'Desactivar' }),
    )
    await waitFor(() => {
      expect(requests).toContainEqual({
        method: 'PATCH',
        path: '/api/users/2/status',
        body: { activo: false },
      })
    })

    const warehouseRow = await screen.findByRole('row', { name: /Luis Bodega/ })
    fireEvent.click(within(warehouseRow).getByRole('button', { name: 'Activar' }))
    const activateDialog = await screen.findByRole('dialog', {
      name: 'Activar usuario',
    })
    fireEvent.click(within(activateDialog).getByRole('button', { name: 'Activar' }))
    await waitFor(() => {
      expect(requests).toContainEqual({
        method: 'PATCH',
        path: '/api/users/3/status',
        body: { activo: true },
      })
    })
  })
})
