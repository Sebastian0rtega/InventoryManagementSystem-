import { apiClient } from '@/shared/api/client'
import { getSessionToken } from '@/lib/sessionToken'
import { env } from '@/lib/env'
import type { DashboardQuery, DashboardSummary } from './types'

function queryString(query: DashboardQuery) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query))
    if (value !== undefined && value !== '') params.set(key, String(value))
  const value = params.toString()
  return value ? `?${value}` : ''
}

export function getDashboardSummary(query: DashboardQuery, signal?: AbortSignal) {
  return apiClient.request<DashboardSummary>(
    `/dashboard/summary${queryString(query)}`,
    signal ? { signal } : {},
  )
}

export async function downloadDashboardExcel(query: DashboardQuery) {
  const baseUrl = env.apiBaseUrl
  const response = await fetch(`${baseUrl}/dashboard/export${queryString(query)}`, {
    headers: { Authorization: `Bearer ${getSessionToken() ?? ''}` },
  })
  if (!response.ok) throw new Error('No se pudo generar el reporte Excel.')
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'reporte-inventario.xlsx'
  link.click()
  URL.revokeObjectURL(url)
}
