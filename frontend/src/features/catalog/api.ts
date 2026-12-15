import { apiClient } from '@/shared/api/client'
import { toQueryString } from '@/shared/api/queryString'
import type {
  Category,
  CategoryInput,
  Product,
  ProductInput,
  ProductListParams,
  ProductListResponse,
} from './types'

export function listCategories(signal?: AbortSignal) {
  return apiClient.request<Category[]>('/categories', signal ? { signal } : {})
}

export function createCategory(input: CategoryInput) {
  return apiClient.request<Category>('/categories', {
    method: 'POST',
    body: input,
  })
}

export function updateCategory(id: number, input: CategoryInput) {
  return apiClient.request<Category>(`/categories/${id}`, {
    method: 'PATCH',
    body: input,
  })
}

export function deleteCategory(id: number) {
  return apiClient.request<void>(`/categories/${id}`, {
    method: 'DELETE',
  })
}

export function listProducts(params: ProductListParams = {}, signal?: AbortSignal) {
  const query = {
    ...params,
    ...(params.active === undefined ? {} : { active: String(params.active) }),
  }
  return apiClient.request<ProductListResponse>(
    `/products${toQueryString(query)}`,
    signal ? { signal } : {},
  )
}

export function createProduct(input: ProductInput) {
  return apiClient.request<Product>('/products', {
    method: 'POST',
    body: input,
  })
}

export function updateProduct(id: number, input: ProductInput) {
  return apiClient.request<Product>(`/products/${id}`, {
    method: 'PATCH',
    body: input,
  })
}

export function deactivateProduct(id: number) {
  return apiClient.request<void>(`/products/${id}`, {
    method: 'DELETE',
  })
}
