import { apiClient } from '@/shared/api/client'
import type { Store } from '@/shared/api/types'

export function listStores(signal?: AbortSignal) {
  return apiClient.request<Store[]>('/stores', signal ? { signal } : {})
}

export function getStore(id: number, signal?: AbortSignal) {
  return apiClient.request<Store>(`/stores/${id}`, signal ? { signal } : {})
}
