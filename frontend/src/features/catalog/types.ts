export type Category = {
  categoria_id: number
  nombre: string
  created_at: string
  updated_at: string
}

export type CategoryInput = {
  nombre: string
}

export type Product = {
  producto_id: number
  categoria_id: number
  sku: string
  nombre: string
  codigo_barras: string | null
  descripcion: string | null
  precio_compra: string
  precio_venta: string
  activo: boolean
  categoria?: {
    categoria_id: number
    nombre: string
  }
}

export type ProductInput = {
  categoryId: number
  sku: string
  barcode?: string | null
  name: string
  description?: string | null
  purchasePrice: number
  salePrice: number
  active: boolean
}

export type ProductListParams = {
  active?: boolean
  categoryId?: number
  search?: string
  page?: number
  limit?: number
  sort?: string
}

export type ProductListResponse = {
  items: Product[]
  page: number
  limit: number
  total: number
}
