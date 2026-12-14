import { ApiError } from '@/lib/httpClient'

export function apiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const details = error.details.filter(
      (detail): detail is string => typeof detail === 'string',
    )
    return [error.message, ...details].join(' ')
  }

  return error instanceof Error ? error.message : 'Ocurrió un error inesperado.'
}
