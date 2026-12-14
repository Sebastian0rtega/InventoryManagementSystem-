import type { Customer } from '@/features/customers/types'

export type SaleInput = {
  customerId?: number
  storeId?: number
  items: Array<{ productId: number; quantity: number }>
}

export type SaleListParams = {
  storeId?: number
  customerId?: number
  page?: number
  limit?: number
}

export type SaleDetail = {
  detalle_venta_id: number
  producto_id: number
  cantidad: number
  precio_venta: string
  subtotal: string
  producto?: {
    producto_id: number
    nombre: string
    sku: string
  }
}

export type Sale = {
  venta_id: number
  cliente_id: number | null
  tienda_id: number
  usuario_id: number
  fecha_venta: string
  total: string
  cliente?: Pick<Customer, 'cliente_id' | 'nombre' | 'rut'> | null
  tienda?: { tienda_id: number; nombre: string }
  usuario?: { usuario_id: number; nombre: string; email: string }
  detalles?: SaleDetail[]
}

export type SaleListResponse = {
  data: Sale[]
  page: number
  limit: number
  total: number
  totalPages: number
}
