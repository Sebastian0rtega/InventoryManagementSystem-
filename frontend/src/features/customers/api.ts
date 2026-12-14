import { apiClient } from '@/shared/api/client'
import { toQueryString } from '@/shared/api/queryString'
import type {
  Customer,
  CustomerInput,
  CustomerListParams,
  CustomerListResponse,
} from './types'

export function listCustomers(params: CustomerListParams = {}, signal?: AbortSignal) {
  return apiClient.request<CustomerListResponse>(
    `/customers${toQueryString(params)}`,
    signal ? { signal } : {},
  )
}

export function createCustomer(input: CustomerInput) {
  return apiClient.request<Customer>('/customers', {
    method: 'POST',
    body: input,
  })
}

export function updateCustomer(id: number, input: CustomerInput) {
  return apiClient.request<Customer>(`/customers/${id}`, {
    method: 'PATCH',
    body: input,
  })
}

export function deactivateCustomer(id: number) {
  return apiClient.request<{ success: boolean; message: string; data: Customer }>(
    `/customers/${id}`,
    { method: 'DELETE' },
  )
}
