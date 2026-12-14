import { describe, expect, it } from 'vitest'
import {
  canAccessModule,
  canAdjustInventory,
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
})

describe('module permission matrix', () => {
  it('grants seller access to sales and customer operations', () => {
    expect(canAccessModule('SELLER', 'sales')).toBe(true)
    expect(canAccessModule('SELLER', 'customers', 'create')).toBe(true)
    expect(canAccessModule('SELLER', 'purchases')).toBe(false)
  })

  it('grants warehouse access to purchases and inventory adjustments', () => {
    expect(canAccessModule('WAREHOUSE', 'purchases')).toBe(true)
    expect(canAccessModule('WAREHOUSE', 'inventory', 'adjust')).toBe(true)
    expect(canAccessModule('WAREHOUSE', 'users')).toBe(false)
  })

  it('limits catalog and user management to admin', () => {
    expect(canAccessModule('ADMIN', 'products', 'delete')).toBe(true)
    expect(canAccessModule('ADMIN', 'users', 'update')).toBe(true)
    expect(canAccessModule('SELLER', 'users')).toBe(false)
  })
})
