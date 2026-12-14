import { apiClient } from '@/shared/api/client'
import { toQueryString } from '@/shared/api/queryString'
import type {
  InventoryAdjustmentInput,
  InventoryAdjustmentResponse,
  InventoryListParams,
  InventoryListResponse,
  InventoryMovementParams,
  InventoryMovementsResponse,
  ProductListResponse,
} from '@/shared/api/types'

type RequestOptions = {
  signal?: AbortSignal
}

export function listInventory(
  params: InventoryListParams = {},
  options: RequestOptions = {},
) {
  return apiClient.request<InventoryListResponse>(
    `/inventory${toQueryString(params)}`,
    options.signal ? { signal: options.signal } : {},
  )
}

export function listActiveProducts(search = '', options: RequestOptions = {}) {
  const params = {
    active: 'true',
    limit: 100,
    ...(search.trim() ? { search: search.trim() } : {}),
  }

  return apiClient.request<ProductListResponse>(
    `/products${toQueryString(params)}`,
    options.signal ? { signal: options.signal } : {},
  )
}

export function getInventoryMovements(
  inventoryId: number,
  params: InventoryMovementParams = {},
  options: RequestOptions = {},
) {
  return apiClient.request<InventoryMovementsResponse>(
    `/inventory/${inventoryId}/movements${toQueryString(params)}`,
    options.signal ? { signal: options.signal } : {},
  )
}

export function adjustInventory(
  input: InventoryAdjustmentInput,
  options: RequestOptions = {},
) {
  return apiClient.request<InventoryAdjustmentResponse>('/inventory/adjustments', {
    method: 'POST',
    body: input,
    redirectOnForbidden: false,
    ...(options.signal ? { signal: options.signal } : {}),
  })
}
