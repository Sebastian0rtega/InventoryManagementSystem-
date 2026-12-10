import { expect, test, type Page, type Route } from '@playwright/test'

const apiOrigin = 'http://127.0.0.1:3000'
const allowedOrigin = 'http://127.0.0.1:4173'
const corsHeaders = {
  'access-control-allow-origin': allowedOrigin,
  'access-control-allow-methods': 'GET,POST,OPTIONS',
  'access-control-allow-headers': 'authorization,content-type',
  'x-request-id': 'authorization-e2e-request',
}

type Role = 'ADMIN' | 'SELLER' | 'WAREHOUSE'

type MockOptions = {
  role?: Role
  loginStatus?: number
  inventoryStatus?: number
}

async function respondJson(route: Route, body: unknown, status = 200) {
  await route.fulfill({
    status,
    headers: { ...corsHeaders, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

async function mockApi(
  page: Page,
  { role = 'ADMIN', loginStatus = 200, inventoryStatus = 200 }: MockOptions = {},
) {
  await page.route(`${apiOrigin}/api/**`, async (route) => {
    const request = route.request()
    const pathname = new URL(request.url()).pathname

    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders })
      return
    }

    if (pathname.endsWith('/auth/login')) {
      if (loginStatus !== 200) {
        await respondJson(
          route,
          {
            success: false,
            error: {
              code: 'UNAUTHORIZED',
              message: 'Credenciales inválidas.',
              details: [],
            },
          },
          loginStatus,
        )
        return
      }

      await respondJson(route, { token: 'e2e-session-token' })
      return
    }

    if (pathname.endsWith('/auth/me')) {
      await respondJson(route, {
        usuario_id: 1,
        rol_id: 1,
        tienda_id: 2,
        email: 'e2e@example.com',
        nombre: 'Usuario E2E',
        activo: true,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
        rol: { rol_id: 1, nombre_rol: role },
      })
      return
    }

    if (pathname.endsWith('/products')) {
      await respondJson(route, {
        items: [{ producto_id: 21, nombre: 'Café', sku: 'SKU-21', activo: true }],
        page: 1,
        limit: 100,
        total: 1,
      })
      return
    }

    if (pathname.endsWith('/inventory')) {
      if (inventoryStatus !== 200) {
        await respondJson(
          route,
          {
            success: false,
            error: {
              code: inventoryStatus === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
              message:
                inventoryStatus === 401 ? 'Sesión expirada.' : 'Acceso denegado.',
              details: [],
            },
          },
          inventoryStatus,
        )
        return
      }

      await respondJson(route, {
        data: [
          {
            inventario_id: 11,
            tienda_id: 2,
            producto_id: 21,
            stock_actual: 2,
            stock_minimo: 3,
            status: 'LOW',
            producto: {
              producto_id: 21,
              nombre: 'Café',
              sku: 'SKU-21',
              codigo_barras: null,
              precio_venta: '10.00',
              activo: true,
            },
            tienda: { tienda_id: 2, nombre: 'Casa Matriz' },
          },
        ],
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
      })
      return
    }

    await respondJson(
      route,
      {
        success: false,
        error: { code: 'NOT_FOUND', message: 'Not found', details: [] },
      },
      404,
    )
  })
}

async function login(page: Page) {
  await page.getByLabel('Correo electrónico').fill('e2e@example.com')
  await page.getByLabel('Contraseña').fill('not-a-real-password')
  await page.getByRole('button', { name: 'Ingresar' }).click()
}

for (const [role, canManageInventory] of [
  ['ADMIN', true],
  ['WAREHOUSE', true],
  ['SELLER', false],
] as const) {
  test(`${role} ve solo las acciones de inventario permitidas`, async ({ page }) => {
    await mockApi(page, { role })
    await page.goto('/inventory')
    await login(page)

    await expect(page.getByRole('heading', { name: 'Inventario' })).toBeVisible()
    await expect(page.getByRole('row', { name: /Café/ })).toBeVisible()

    if (canManageInventory) {
      await expect(
        page.getByRole('link', { name: 'Ajustes de inventario' }),
      ).toBeVisible()
      await expect(page.getByRole('button', { name: 'Ver movimientos' })).toBeVisible()
      await expect(
        page.getByRole('button', { name: 'Ajustar', exact: true }),
      ).toBeVisible()
    } else {
      await expect(
        page.getByRole('link', { name: 'Ajustes de inventario' }),
      ).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Ver movimientos' })).toHaveCount(0)
      await expect(
        page.getByRole('button', { name: 'Ajustar', exact: true }),
      ).toHaveCount(0)
    }
  })
}

test('SELLER no puede abrir directamente la ruta de ajustes', async ({ page }) => {
  await mockApi(page, { role: 'SELLER' })
  await page.goto('/inventory/adjustments')
  await login(page)

  await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
})

test('un 401 al iniciar sesión muestra el error sin guardar un token', async ({
  page,
}) => {
  await mockApi(page, { loginStatus: 401 })
  await page.goto('/login')
  await login(page)

  await expect(page.getByRole('alert')).toHaveText('Credenciales inválidas.')
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('inventory.accessToken')))
    .toBeNull()
})

test('un 403 de la API de inventario lleva a acceso denegado', async ({ page }) => {
  await mockApi(page, { inventoryStatus: 403 })
  await page.addInitScript(() => {
    sessionStorage.setItem('inventory.accessToken', 'e2e-session-token')
  })
  await page.goto('/inventory')

  await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible()
})
