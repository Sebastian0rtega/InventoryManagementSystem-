export type Supplier = {
  proveedor_id: number
  nombre: string
  rut: string
  email: string
  telefono: string | null
  activo: boolean
  created_at: string
  updated_at: string
}

export type SupplierInput = {
  nombre: string
  rut: string
  email: string
  telefono?: string
}

export type SupplierListParams = {
  q?: string
  activo?: boolean
  page?: number
  limit?: number
}

export type SupplierListResponse = {
  data: Supplier[]
  page: number
  limit: number
  total: number
  totalPages: number
}
