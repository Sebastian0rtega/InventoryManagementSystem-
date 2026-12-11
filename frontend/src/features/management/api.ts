import { apiClient } from '@/shared/api/client'

export type Category = {
  categoria_id: number
  nombre: string
}

export type Product = {
  producto_id: number
  categoria_id: number
  sku: string
  codigo_barras: string | null
  descripcion: string | null
  nombre: string
  precio_compra: string
  precio_venta: string
  activo: boolean
  categoria?: Category
}

export type ProductList = {
  items: Product[]
  page: number
  limit: number
  total: number
}

export type Contact = {
  cliente_id?: number
  proveedor_id?: number
  nombre: string
  rut: string
  telefono: string | null
  email: string
  activo: boolean
}

export type PageResult<T> = {
  data: T[]
  page: number
  limit: number
  total: number
  totalPages: number
}

export type UserRecord = {
  usuario_id: number
  rol_id: number
  tienda_id: number
  email: string
  nombre: string
  activo: boolean
  created_at: string
  updated_at: string
  rol?: { rol_id: number; nombre_rol: string }
  tienda?: { tienda_id: number; nombre: string }
}

export type UserList = {
  items: UserRecord[]
  page: number
  pageSize: number
  total: number
}

export type SaleRecord = {
  venta_id: number
  cliente_id: number | null
  tienda_id: number
  total: string
  created_at?: string
  fecha_venta?: string
  cliente?: { cliente_id: number; nombre: string; rut: string }
  tienda?: { tienda_id: number; nombre: string }
  detalles?: Array<{
    producto_id: number
    cantidad: number
    precio_venta: string
    subtotal?: string
    producto?: { nombre: string; sku: string }
  }>
}

export type PurchaseRecord = {
  compra_id: number
  proveedor_id: number
  tienda_id: number
  tipo_documento: string
  numero_documento: string
  metodo_pago?: string
  total: string
  created_at?: string
  fecha_compra?: string
  proveedor?: { proveedor_id: number; nombre: string; rut: string }
  tienda?: { tienda_id: number; nombre: string }
  detalles?: Array<{
    producto_id: number
    cantidad: number
    precio_compra: string
    subtotal?: string
    producto?: { nombre: string; sku: string }
  }>
}

export type ProductInput = {
  categoryId: number
  sku: string
  barcode?: string | null
  name: string
  description?: string | null
  purchasePrice: number
  salePrice: number
  active?: boolean
}

export type ContactInput = {
  nombre: string
  rut: string
  email: string
  telefono?: string
}

export type UserInput = {
  email: string
  nombre: string
  password: string
  rol: 'ADMIN' | 'SELLER' | 'WAREHOUSE'
  tienda_id?: number
}

export type ManagedUserUpdateInput = {
  email: string
  nombre: string
  password?: string
  rol: UserInput['rol']
  tienda_id?: number
}

export type SaleInput = {
  customerId?: number
  storeId?: number
  items: Array<{ productId: number; quantity: number }>
}

export type PurchaseInput = {
  supplierId: number
  storeId: number
  documentType: 'BOLETA' | 'FACTURA' | 'GUIA_DESPACHO' | 'OTRO'
  documentNumber: string
  paymentMethod: 'EFECTIVO' | 'TRANSFERENCIA' | 'DEBITO' | 'CREDITO' | 'OTRO'
  items: Array<{ productId: number; quantity: number; unitCost: number }>
}

type RequestOptions = { signal?: AbortSignal }

function queryString(params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

function options(signal?: AbortSignal) {
  return signal ? { signal } : {}
}

export function listCategories(requestOptions?: RequestOptions) {
  return apiClient.request<Category[]>('/categories', options(requestOptions?.signal))
}

export function createCategory(nombre: string) {
  return apiClient.request<Category>('/categories', {
    method: 'POST',
    body: { nombre },
  })
}

export function updateCategory(id: number, nombre: string) {
  return apiClient.request<Category>(`/categories/${id}`, {
    method: 'PATCH',
    body: { nombre },
  })
}

export function deleteCategory(id: number) {
  return apiClient.request<void>(`/categories/${id}`, { method: 'DELETE' })
}

export function listProducts(
  params: {
    search?: string
    categoryId?: number
    active?: boolean
    page?: number
    limit?: number
  } = {},
  requestOptions?: RequestOptions,
) {
  return apiClient.request<ProductList>(
    `/products${queryString(params)}`,
    options(requestOptions?.signal),
  )
}

export function createProduct(input: ProductInput) {
  return apiClient.request<Product>('/products', { method: 'POST', body: input })
}

export function updateProduct(id: number, input: ProductInput) {
  return apiClient.request<Product>(`/products/${id}`, {
    method: 'PATCH',
    body: input,
  })
}

export function deactivateProduct(id: number) {
  return apiClient.request<void>(`/products/${id}`, { method: 'DELETE' })
}

function listContacts(
  resource: 'customers' | 'suppliers',
  params: {
    q?: string
    activo?: boolean
    page?: number
    limit?: number
  } = {},
  requestOptions?: RequestOptions,
) {
  return apiClient.request<PageResult<Contact>>(
    `/${resource}${queryString(params)}`,
    options(requestOptions?.signal),
  )
}

function saveContact(
  resource: 'customers' | 'suppliers',
  input: ContactInput,
  id?: number,
) {
  return apiClient.request<Contact>(id ? `/${resource}/${id}` : `/${resource}`, {
    method: id ? 'PATCH' : 'POST',
    body: input,
  })
}

function deactivateContact(resource: 'customers' | 'suppliers', id: number) {
  return apiClient.request<unknown>(`/${resource}/${id}`, { method: 'DELETE' })
}

export const customersApi = {
  list: (
    params: Parameters<typeof listContacts>[1] = {},
    requestOptions?: RequestOptions,
  ) => listContacts('customers', params, requestOptions),
  save: (input: ContactInput, id?: number) => saveContact('customers', input, id),
  deactivate: (id: number) => deactivateContact('customers', id),
}

export const suppliersApi = {
  list: (
    params: Parameters<typeof listContacts>[1] = {},
    requestOptions?: RequestOptions,
  ) => listContacts('suppliers', params, requestOptions),
  save: (input: ContactInput, id?: number) => saveContact('suppliers', input, id),
  deactivate: (id: number) => deactivateContact('suppliers', id),
}

export function listUsers(page = 1, pageSize = 10, requestOptions?: RequestOptions) {
  return apiClient.request<UserList>(
    `/users${queryString({ page, pageSize })}`,
    options(requestOptions?.signal),
  )
}

export function createUser(input: UserInput) {
  return apiClient.request<UserRecord>('/users', { method: 'POST', body: input })
}

export function updateManagedUser(id: number, input: ManagedUserUpdateInput) {
  return apiClient.request<UserRecord>(`/users/${id}`, {
    method: 'PATCH',
    body: input,
  })
}

export function updateUserStatus(id: number, activo: boolean) {
  return apiClient.request<UserRecord>(`/users/${id}/status`, {
    method: 'PATCH',
    body: { activo },
  })
}

export function updateOwnProfile(
  id: number,
  input: { email: string; nombre: string; password?: string },
) {
  return apiClient.request<UserRecord>(`/users/${id}`, {
    method: 'PATCH',
    body: input,
  })
}

export function listSales(
  params: { page?: number; limit?: number; customerId?: number; storeId?: number } = {},
  requestOptions?: RequestOptions,
) {
  return apiClient.request<PageResult<SaleRecord>>(
    `/sales${queryString(params)}`,
    options(requestOptions?.signal),
  )
}

export function createSale(input: SaleInput) {
  return apiClient.request<SaleRecord>('/sales', { method: 'POST', body: input })
}

export function listPurchases(
  params: { page?: number; limit?: number; supplierId?: number; storeId?: number } = {},
  requestOptions?: RequestOptions,
) {
  return apiClient.request<PageResult<PurchaseRecord>>(
    `/purchases${queryString(params)}`,
    options(requestOptions?.signal),
  )
}

export function createPurchase(input: PurchaseInput) {
  return apiClient.request<PurchaseRecord>('/purchases', {
    method: 'POST',
    body: input,
  })
}
