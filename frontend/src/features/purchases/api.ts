import { apiClient } from '@/shared/api/client'
import { toQueryString } from '@/shared/api/queryString'
import type {
  Purchase,
  PurchaseInput,
  PurchaseListParams,
  PurchaseListResponse,
} from './types'

export function listPurchases(params: PurchaseListParams = {}, signal?: AbortSignal) {
  return apiClient.request<PurchaseListResponse>(
    `/purchases${toQueryString(params)}`,
    signal ? { signal } : {},
  )
}

export function getPurchase(id: number, signal?: AbortSignal) {
  return apiClient.request<Purchase>(`/purchases/${id}`, signal ? { signal } : {})
}

export function createPurchase(input: PurchaseInput) {
  return apiClient.request<Purchase>('/purchases', {
    method: 'POST',
    body: input,
    redirectOnForbidden: false,
  })
}
