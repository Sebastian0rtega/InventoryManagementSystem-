import { apiClient } from '@/shared/api/client'
import { toQueryString } from '@/shared/api/queryString'
import type {
  Supplier,
  SupplierInput,
  SupplierListParams,
  SupplierListResponse,
} from './types'

export function listSuppliers(params: SupplierListParams = {}, signal?: AbortSignal) {
  return apiClient.request<SupplierListResponse>(
    `/suppliers${toQueryString(params)}`,
    signal ? { signal } : {},
  )
}

export function createSupplier(input: SupplierInput) {
  return apiClient.request<Supplier>('/suppliers', {
    method: 'POST',
    body: input,
  })
}

export function updateSupplier(id: number, input: SupplierInput) {
  return apiClient.request<Supplier>(`/suppliers/${id}`, {
    method: 'PATCH',
    body: input,
  })
}

export function deactivateSupplier(id: number) {
  return apiClient.request<{ success: boolean; message: string; data: Supplier }>(
    `/suppliers/${id}`,
    { method: 'DELETE' },
  )
}
