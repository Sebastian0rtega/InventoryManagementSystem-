import { ApiError } from '@/lib/httpClient'
import type {
  InventoryListParams,
  InventoryListResponse,
  InventoryMovementsResponse,
} from '@/shared/api/types'

export const pageSizes = [10, 20, 50, 100] as const
export const statuses = ['NORMAL', 'LOW', 'OUT'] as const
export const sorts = ['stock_actual', '-stock_actual'] as const

export type InventoryStatus = (typeof statuses)[number]
export type InventorySort = (typeof sorts)[number]
export type InventoryItem = InventoryListResponse['data'][number]
export type Movement = InventoryMovementsResponse['data'][number]
export type ResolvedInventoryParams = InventoryListParams & {
  page: number
  limit: number
}

export function positiveInteger(value: string | null): number | undefined {
  if (!value || !/^[1-9]\d*$/.test(value)) {
    return undefined
  }

  const parsed = Number(value)
  return Number.isSafeInteger(parsed) ? parsed : undefined
}

export function readListParams(searchParams: URLSearchParams): ResolvedInventoryParams {
  const page = positiveInteger(searchParams.get('page')) ?? 1
  const rawLimit = positiveInteger(searchParams.get('limit')) ?? 20
  const limit = rawLimit <= 100 ? rawLimit : 20
  const search = searchParams.get('search')?.trim()
  const storeId = positiveInteger(searchParams.get('storeId'))
  const statusValue = searchParams.get('status')
  const sortValue = searchParams.get('sort')

  return {
    page,
    limit,
    ...(search ? { search } : {}),
    ...(storeId ? { storeId } : {}),
    ...(statuses.includes(statusValue as InventoryStatus)
      ? { status: statusValue as InventoryStatus }
      : {}),
    ...(sorts.includes(sortValue as InventorySort)
      ? { sort: sortValue as InventorySort }
      : {}),
  }
}

export function sameFiltersExceptPage(
  previousKey: readonly unknown[] | undefined,
  params: InventoryListParams,
): boolean {
  const previous = previousKey?.[previousKey.length - 1]
  if (!previous || typeof previous !== 'object') {
    return false
  }

  const previousParams = previous as Record<string, unknown>
  return (
    previousParams.page !== params.page &&
    previousParams.limit === params.limit &&
    previousParams.search === params.search &&
    previousParams.storeId === params.storeId &&
    previousParams.status === params.status &&
    previousParams.sort === params.sort
  )
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 401:
        return 'Tu sesión ya no es válida. Inicia sesión nuevamente para consultar el inventario.'
      case 403:
        return 'Tu cuenta no tiene permisos para consultar este inventario.'
      case 404:
        return 'No se encontró el recurso de inventario solicitado.'
      case 500:
        return 'El servidor encontró un problema al cargar el inventario. Inténtalo de nuevo.'
      default:
        return error.status >= 500
          ? 'El servidor no pudo completar la consulta. Inténtalo de nuevo.'
          : error.message
    }
  }

  return error instanceof Error
    ? error.message
    : 'No se pudo cargar el inventario. Inténtalo de nuevo.'
}

export function statusLabel(status: InventoryStatus): string {
  switch (status) {
    case 'LOW':
      return 'LOW · Stock bajo'
    case 'OUT':
      return 'OUT · Sin stock'
    default:
      return 'NORMAL · Stock normal'
  }
}

export function movementLabel(movement: Movement): string {
  switch (movement.tipo_movimiento) {
    case 'ENTRADA_COMPRA':
    case 'AJUSTE_ENTRADA':
      return 'Entrada'
    case 'SALIDA_VENTA':
    case 'AJUSTE_SALIDA':
      return 'Salida'
    case 'MERMA':
      return 'Merma'
    case 'TRASLADO':
      return 'Traslado'
    default:
      return 'Ajuste'
  }
}

export function formatDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('es', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date)
}
