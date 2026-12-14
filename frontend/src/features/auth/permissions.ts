import type { CurrentUserResponse } from '@/shared/api/types'

export type UserRole = CurrentUserResponse['rol']['nombre_rol']

export type ModulePermission =
  | 'dashboard'
  | 'inventory'
  | 'sales'
  | 'purchases'
  | 'products'
  | 'categories'
  | 'suppliers'
  | 'customers'
  | 'users'

export type ModuleAction = 'view' | 'create' | 'update' | 'delete' | 'adjust'

const modulePermissions: Record<
  ModulePermission,
  Partial<Record<UserRole, readonly ModuleAction[]>>
> = {
  dashboard: {
    ADMIN: ['view'],
    SELLER: ['view'],
    WAREHOUSE: ['view'],
  },
  inventory: {
    ADMIN: ['view', 'adjust'],
    SELLER: ['view'],
    WAREHOUSE: ['view', 'adjust'],
  },
  sales: {
    ADMIN: ['view', 'create', 'update'],
    SELLER: ['view', 'create', 'update'],
  },
  purchases: {
    ADMIN: ['view', 'create', 'update'],
    WAREHOUSE: ['view', 'create', 'update'],
  },
  products: {
    ADMIN: ['view', 'create', 'update', 'delete'],
    SELLER: ['view'],
    WAREHOUSE: ['view'],
  },
  categories: {
    ADMIN: ['view', 'create', 'update', 'delete'],
  },
  suppliers: {
    ADMIN: ['view', 'create', 'update', 'delete'],
    WAREHOUSE: ['view'],
  },
  customers: {
    ADMIN: ['view', 'create', 'update', 'delete'],
    SELLER: ['view', 'create', 'update'],
  },
  users: {
    ADMIN: ['view', 'create', 'update', 'delete'],
  },
}

export function canAccessModule(
  role: UserRole,
  module: ModulePermission,
  action: ModuleAction = 'view',
): boolean {
  return modulePermissions[module]?.[role]?.includes(action) ?? false
}

export function canAdjustInventory(role: UserRole): boolean {
  return canAccessModule(role, 'inventory', 'adjust')
}

export function canViewInventoryMovements(role: UserRole): boolean {
  return role === 'ADMIN' || role === 'WAREHOUSE'
}
