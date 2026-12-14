import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page, type Route } from '@playwright/test'

const apiOrigin = 'http://127.0.0.1:3000'
const allowedOrigin = 'http://127.0.0.1:4173'
const corsHeaders = {
  'access-control-allow-origin': allowedOrigin,
  'access-control-allow-methods': 'GET,POST,OPTIONS,PATCH,DELETE',
  'access-control-allow-headers': 'authorization,content-type',
  'access-control-expose-headers': 'x-request-id',
  'x-request-id': 'sales-customers-e2e',
}

type E2ECustomer = {
  cliente_id: number
  nombre: string
  rut: string
  email: string
  telefono: string | null
  activo: boolean
  created_at: string
  updated_at: string
}

const customer: E2ECustomer = {
  cliente_id: 7,
  nombre: 'Camila Rojas',
  rut: '12345678-5',
  email: 'camila@example.com',
  telefono: '+56912345678',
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

async function respondJson(route: Route, body: unknown, status = 200) {
  await route.fulfill({
    status,
    headers: { ...corsHeaders, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

async function mockSalesAndCustomers(page: Page) {
  const createdCustomers = [customer]
  let saleBody: unknown

  await page.route(`${apiOrigin}/api/**`, async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders })
      return
    }

    if (url.pathname.endsWith('/auth/login')) {
      await respondJson(route, { token: 'sales-customers-token' })
      return
    }

    if (url.pathname.endsWith('/auth/me')) {
      await respondJson(route, {
        usuario_id: 1,
        rol_id: 2,
        tienda_id: 2,
        email: 'seller@example.com',
        nombre: 'Seller E2E',
        activo: true,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
        rol: { rol_id: 2, nombre_rol: 'SELLER' },
      })
      return
    }

    if (url.pathname.endsWith('/customers')) {
      if (request.method() === 'POST') {
        const input = request.postDataJSON() as Record<string, unknown>
        const created = {
          ...customer,
          cliente_id: 8,
          nombre: String(input.nombre),
          rut: String(input.rut),
          email: String(input.email),
          telefono: typeof input.telefono === 'string' ? input.telefono : null,
        }
        createdCustomers.push(created)
        await respondJson(route, created, 201)
        return
      }

      const search = url.searchParams.get('q')?.toLowerCase()
      const rows = search
        ? createdCustomers.filter((row) =>
            [row.nombre, row.email, row.rut].some((value) =>
              value.toLowerCase().includes(search),
            ),
          )
        : createdCustomers
      await respondJson(route, {
        data: rows,
        page: Number(url.searchParams.get('page') ?? 1),
        limit: Number(url.searchParams.get('limit') ?? 20),
        total: rows.length,
        totalPages: rows.length ? 1 : 0,
      })
      return
    }

    if (url.pathname.endsWith('/inventory')) {
      await respondJson(route, inventory)
      return
    }

    if (url.pathname.endsWith('/sales')) {
      if (request.method() === 'POST') {
        saleBody = request.postDataJSON()
        await respondJson(
          route,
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
        return
      }
      await respondJson(route, {
        data: [],
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
      })
      return
    }

    await respondJson(
      route,
      { error: { code: 'NOT_FOUND', message: 'Not found' } },
      404,
    )
  })

  return {
    getSaleBody: () => saleBody,
  }
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(results.violations).toEqual([])
}

async function signInAsSeller(page: Page, path: string) {
  await page.goto(path)
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible()
  await page.getByLabel('Correo electrónico').fill('seller@example.com')
  await page.getByLabel('Contraseña').fill('not-a-real-password')
  await page.getByRole('button', { name: 'Ingresar' }).click()
}

test('seller registers a stock-checked sale and sees its confirmation', async ({
  page,
}) => {
  const api = await mockSalesAndCustomers(page)
  await signInAsSeller(page, '/sales')
  await expect(page.getByRole('heading', { name: 'Ventas' })).toBeVisible()
  await expect(page.locator('.app-shell')).toHaveCSS('display', 'grid')
  await expect(page.locator('.sidebar')).toHaveCSS('display', 'flex')
  await expect(
    page
      .getByRole('complementary', { name: 'Navegación principal' })
      .getByRole('link', { name: 'Clientes' }),
  ).toBeVisible()
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Nueva venta' }).click()
  await page.getByLabel('Cliente (opcional)').selectOption('7')
  await page.getByLabel('Producto 1').selectOption('21')
  await page.getByLabel('Cantidad').fill('2')
  await page.getByRole('button', { name: 'Revisar venta' }).click()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Confirmar venta' }).click()

  await expect(page.getByText('Venta registrada correctamente.')).toBeVisible()
  expect(api.getSaleBody()).toEqual({
    customerId: 7,
    items: [{ productId: 21, quantity: 2 }],
  })
})

test('seller creates a customer from the customer module', async ({ page }) => {
  await mockSalesAndCustomers(page)
  await signInAsSeller(page, '/customers')
  await expect(page.getByRole('heading', { name: 'Clientes' })).toBeVisible()
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Nuevo cliente' }).click()
  await page.getByRole('textbox', { name: 'Nombre' }).fill('Diego Perez')
  await page.getByRole('textbox', { name: 'RUT' }).fill('11111111-1')
  await page
    .getByRole('textbox', { name: 'Correo electrónico' })
    .fill('diego@example.com')
  await page.getByRole('button', { name: 'Crear cliente' }).click()

  await expect(page.getByText('Cliente creado correctamente.')).toBeVisible()
  await expect(page.getByText('Diego Perez')).toBeVisible()
})
