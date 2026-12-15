import type { Supplier } from '@/features/suppliers/types'

export type PurchaseDetail = {
  detalle_compra_id?: number
  producto_id: number
  cantidad: number
  costo_unitario?: string
  precio_compra?: string
  subtotal?: string
  producto?: {
    producto_id: number
    nombre: string
    sku: string
  }
}

export type Purchase = {
  compra_id: number
  proveedor_id: number
  tienda_id: number
  usuario_id?: number
  fecha_compra?: string
  tipo_documento: 'BOLETA' | 'FACTURA' | 'GUIA_DESPACHO' | 'OTRO'
  numero_documento: string
  metodo_pago: 'EFECTIVO' | 'TRANSFERENCIA' | 'DEBITO' | 'CREDITO' | 'OTRO'
  total: string
  proveedor?: Pick<Supplier, 'proveedor_id' | 'nombre' | 'rut'> | null
  tienda?: { tienda_id: number; nombre: string }
  detalles?: PurchaseDetail[]
}

export type PurchaseInput = {
  supplierId: number
  storeId: number
  documentType: Purchase['tipo_documento']
  documentNumber: string
  paymentMethod: Purchase['metodo_pago']
  items: Array<{ productId: number; quantity: number; unitCost: number }>
}

export type PurchaseListParams = {
  supplierId?: number
  storeId?: number
  page?: number
  limit?: number
}

export type PurchaseListResponse = {
  data: Purchase[]
  page: number
  limit: number
  total: number
  totalPages: number
}
