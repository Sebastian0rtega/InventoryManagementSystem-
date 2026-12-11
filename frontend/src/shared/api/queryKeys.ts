import type { InventoryListParams, InventoryMovementParams } from '@/shared/api/types'

export const queryKeys = {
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
    all: ['products'] as const,
    active: (search = '') => [...queryKeys.products.all, 'active', search] as const,
  },
  management: {
    categories: ['management', 'categories'] as const,
    products: ['management', 'products'] as const,
    productList: (params: Record<string, unknown>) =>
      [...queryKeys.management.products, params] as const,
    customers: ['management', 'customers'] as const,
    suppliers: ['management', 'suppliers'] as const,
    sales: ['management', 'sales'] as const,
    purchases: ['management', 'purchases'] as const,
    users: ['management', 'users'] as const,
  },
}
