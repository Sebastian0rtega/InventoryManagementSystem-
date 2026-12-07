import { z } from 'zod'
import { ApiError } from '@/lib/httpClient'
import type { ActiveProductSummary } from '@/shared/api/types'

export type AdjustmentField = 'productId' | 'storeId' | 'tipo' | 'cantidad' | 'motivo'
export type FormValues = Record<AdjustmentField, string>
export type AdjustmentSeed = {
  product?: ActiveProductSummary
  storeId?: number
  storeName?: string
}

export const positiveIntegerField = z
  .string()
  .regex(/^\d+$/, 'Ingresa un número entero positivo.')
  .transform(Number)
  .pipe(z.number().int().positive('Ingresa un número entero positivo.'))

export const adjustmentFormSchema = z.object({
  productId: positiveIntegerField,
  tipo: z.enum(['ENTRADA', 'SALIDA']),
  cantidad: positiveIntegerField,
  motivo: z
    .string()
    .trim()
    .min(3, 'El motivo debe tener entre 3 y 255 caracteres.')
    .max(255, 'El motivo debe tener entre 3 y 255 caracteres.'),
})

export function adjustmentError(error: unknown): {
  title: string
  details: string[]
} {
  if (!(error instanceof ApiError)) {
    return {
      title: 'No se pudo completar el ajuste.',
      details: error instanceof Error ? [error.message] : [],
    }
  }

  switch (error.code) {
    case 'INSUFFICIENT_STOCK':
    case 'STOCK_INSUFFICIENT':
      return {
        title: 'No hay stock suficiente para realizar esta salida.',
        details: error.details.filter(
          (detail): detail is string => typeof detail === 'string',
        ),
      }
    case 'VALIDATION_ERROR':
      return {
        title: 'Los datos del ajuste no cumplen las reglas del inventario.',
        details: error.details.map((detail) =>
          typeof detail === 'string'
            ? detail
            : (JSON.stringify(detail) ?? String(detail)),
        ),
      }
    case 'FORBIDDEN':
      return {
        title: 'No tienes permiso para ajustar stock en esa tienda.',
        details: [],
      }
    case 'NOT_FOUND':
      return {
        title: 'No se encontró el producto o la tienda seleccionada.',
        details: [],
      }
    default:
      return {
        title: 'No se pudo completar el ajuste.',
        details: [error.message],
      }
  }
}

export function focusableElements(element: HTMLElement): HTMLElement[] {
  return Array.from(
    element.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  )
}
