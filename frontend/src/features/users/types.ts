import type { UserRole } from '@/features/auth/permissions'

export type ManagedUser = {
  usuario_id: number
  rol_id: number
  tienda_id: number
  email: string
  nombre: string
  activo: boolean
  created_at: string
  updated_at: string
  rol?: {
    rol_id: number
    nombre_rol: UserRole
  }
  tienda?: {
    tienda_id: number
    nombre: string
    direccion?: string
  }
}

export type UserListParams = {
  page?: number
  pageSize?: number
}

export type UserListResponse = {
  items: ManagedUser[]
  page: number
  pageSize: number
  total: number
}

export type CreateUserInput = {
  nombre: string
  email: string
  password: string
  rol: UserRole
  tienda_id?: number
}

export type UpdateUserInput = {
  nombre?: string
  email?: string
  rol?: UserRole
  tienda_id?: number
  password?: string
}
