import { apiClient } from '@/shared/api/client'
import { toQueryString } from '@/shared/api/queryString'
import type { Sale, SaleInput, SaleListParams, SaleListResponse } from './types'

export function listSales(params: SaleListParams = {}, signal?: AbortSignal) {
  return apiClient.request<SaleListResponse>(
    `/sales${toQueryString(params)}`,
    signal ? { signal } : {},
  )
}

export function getSale(id: number, signal?: AbortSignal) {
  return apiClient.request<Sale>(`/sales/${id}`, signal ? { signal } : {})
}

export function createSale(input: SaleInput) {
  return apiClient.request<Sale>('/sales', {
    method: 'POST',
    body: input,
    redirectOnForbidden: false,
  })
}
