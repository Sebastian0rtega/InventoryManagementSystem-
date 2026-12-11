import { describe, expect, it } from 'vitest'
import {
  canAccessCustomers,
  canAccessPurchases,
  canAccessSales,
  canAccessSuppliers,
  canAdjustInventory,
  canManageCatalog,
  canManageUsers,
  canViewInventoryMovements,
} from './permissions'

describe('inventory permissions', () => {
  it.each([
    ['ADMIN', true],
    ['WAREHOUSE', true],
    ['SELLER', false],
  ] as const)('applies the business permissions for %s', (role, expected) => {
    expect(canAdjustInventory(role)).toBe(expected)
    expect(canViewInventoryMovements(role)).toBe(expected)
  })

  it.each([
    ['ADMIN', true, true, true, true, true],
    ['SELLER', false, true, true, false, false],
    ['WAREHOUSE', false, false, false, true, true],
  ] as const)(
    'exposes the right modules to %s',
    (role, admin, customer, sale, warehouse, purchase) => {
      expect(canManageCatalog(role)).toBe(admin)
      expect(canManageUsers(role)).toBe(admin)
      expect(canAccessCustomers(role)).toBe(customer || admin)
      expect(canAccessSales(role)).toBe(sale || admin)
      expect(canAccessSuppliers(role)).toBe(warehouse || admin)
      expect(canAccessPurchases(role)).toBe(purchase || admin)
    },
  )
})
