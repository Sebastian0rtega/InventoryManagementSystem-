import type { CustomerListParams } from '@/features/customers/types'
import type { ProductListParams } from '@/features/catalog/types'
import type { PurchaseListParams } from '@/features/purchases/types'
import type { SaleListParams } from '@/features/sales/types'
import type { SupplierListParams } from '@/features/suppliers/types'
import type { UserListParams } from '@/features/users/types'
import type { InventoryListParams, InventoryMovementParams } from '@/shared/api/types'
import type { DashboardQuery } from '@/features/dashboard/types'

export const queryKeys = {
  dashboard: {
    summary: (params: DashboardQuery = {}) => ['dashboard', 'summary', params] as const,
  },
  auth: {
    currentUser: ['auth', 'current-user'] as const,
  },
  inventory: {
    all: ['inventory'] as const,
    lists: () => [...queryKeys.inventory.all, 'list'] as const,
    list: (params: InventoryListParams = {}) =>
      [...queryKeys.inventory.lists(), params] as const,
    movementList: (inventoryId: number) =>
      [...queryKeys.inventory.all, 'movements', inventoryId] as const,
    movements: (inventoryId: number, params: InventoryMovementParams = {}) =>
      [...queryKeys.inventory.movementList(inventoryId), params] as const,
  },
  products: {
    active: (search = '') => ['products', 'active', search] as const,
    all: ['products'] as const,
    lists: () => ['products', 'list'] as const,
    list: (params: ProductListParams = {}) => ['products', 'list', params] as const,
  },
  customers: {
    all: ['customers'] as const,
    lists: () => [...queryKeys.customers.all, 'list'] as const,
    list: (params: CustomerListParams = {}) =>
      [...queryKeys.customers.lists(), params] as const,
  },
  sales: {
    all: ['sales'] as const,
    lists: () => [...queryKeys.sales.all, 'list'] as const,
    list: (params: SaleListParams = {}) =>
      [...queryKeys.sales.lists(), params] as const,
    detail: (id: number) => [...queryKeys.sales.all, 'detail', id] as const,
  },
  purchases: {
    all: ['purchases'] as const,
    lists: () => [...queryKeys.purchases.all, 'list'] as const,
    list: (params: PurchaseListParams = {}) =>
      [...queryKeys.purchases.lists(), params] as const,
    detail: (id: number) => [...queryKeys.purchases.all, 'detail', id] as const,
  },
  suppliers: {
    all: ['suppliers'] as const,
    lists: () => [...queryKeys.suppliers.all, 'list'] as const,
    list: (params: SupplierListParams = {}) =>
      [...queryKeys.suppliers.lists(), params] as const,
  },
  users: {
    all: ['users'] as const,
    lists: () => [...queryKeys.users.all, 'list'] as const,
    list: (params: UserListParams = {}) =>
      [...queryKeys.users.lists(), params] as const,
  },
  stores: {
    all: ['stores'] as const,
  },
}

