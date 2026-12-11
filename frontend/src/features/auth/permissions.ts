import type { CurrentUserResponse } from '@/shared/api/types'

export type UserRole = CurrentUserResponse['rol']['nombre_rol']

export function canAdjustInventory(role: UserRole): boolean {
  return role === 'ADMIN' || role === 'WAREHOUSE'
}

export function canViewInventoryMovements(role: UserRole): boolean {
  return role === 'ADMIN' || role === 'WAREHOUSE'
}

export function canManageCatalog(role: UserRole): boolean {
  return role === 'ADMIN'
}

export function canAccessCustomers(role: UserRole): boolean {
  return role === 'ADMIN' || role === 'SELLER'
}

export function canAccessSuppliers(role: UserRole): boolean {
  return role === 'ADMIN' || role === 'WAREHOUSE'
}

export function canAccessSales(role: UserRole): boolean {
  return role === 'ADMIN' || role === 'SELLER'
}

export function canAccessPurchases(role: UserRole): boolean {
  return role === 'ADMIN' || role === 'WAREHOUSE'
}

export function canManageUsers(role: UserRole): boolean {
  return role === 'ADMIN'
}
