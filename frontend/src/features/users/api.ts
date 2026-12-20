import { apiClient } from '@/shared/api/client'
import { toQueryString } from '@/shared/api/queryString'
import type {
  CreateUserInput,
  ManagedUser,
  UpdateUserInput,
  UserListParams,
  UserListResponse,
} from './types'

export function listUsers(params: UserListParams = {}, signal?: AbortSignal) {
  return apiClient.request<UserListResponse>(
    `/users${toQueryString(params)}`,
    signal ? { signal } : {},
  )
}

export function getUser(id: number, signal?: AbortSignal) {
  return apiClient.request<ManagedUser>(`/users/${id}`, signal ? { signal } : {})
}

export function createUser(input: CreateUserInput) {
  return apiClient.request<ManagedUser>('/users', {
    method: 'POST',
    body: input,
  })
}

export function updateUser(id: number, input: UpdateUserInput) {
  return apiClient.request<ManagedUser>(`/users/${id}`, {
    method: 'PATCH',
    body: input,
  })
}

export function updateUserStatus(id: number, activo: boolean) {
  return apiClient.request<ManagedUser>(`/users/${id}/status`, {
    method: 'PATCH',
    body: { activo },
  })
}
