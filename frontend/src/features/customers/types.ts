export type Customer = {
  cliente_id: number
  nombre: string
  rut: string
  email: string
  telefono: string | null
  activo: boolean
  created_at: string
  updated_at: string
}

export type CustomerListParams = {
  q?: string
  activo?: boolean
  page?: number
  limit?: number
}

export type CustomerListResponse = {
  data: Customer[]
  page: number
  limit: number
  total: number
  totalPages: number
}

export type CustomerInput = {
  nombre: string
  rut: string
  email: string
  telefono?: string
}
