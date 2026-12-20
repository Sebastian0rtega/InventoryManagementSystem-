export type DashboardQuery = {
  storeId?: number | undefined
  from?: string | undefined
  to?: string | undefined
}
export type DashboardSummary = {
  filters: {
    storeId: number | null
    storeName: string | null
    from: string | null
    to: string | null
  }
  sales: { count: number; totalAmount: number; averageTicket: number } | null
  purchases: { count: number; totalAmount: number } | null
  inventory: {
    totalItems: number
    totalUnits: number
    normalCount: number
    lowCount: number
    outCount: number
  }
  users: { total: number; active: number; inactive: number } | null
  series: { date: string; salesTotal: number; purchasesTotal: number }[]
  lowStockItems: {
    inventario_id: number
    producto: string
    sku: string
    tienda: string
    cantidad: number
    stock_minimo: number
    status: 'LOW' | 'OUT'
  }[]
  recentSales: {
    venta_id: number
    fecha_venta: string
    tienda: string
    cliente: string
    total: number
  }[]
  recentPurchases: {
    compra_id: number
    fecha_compra: string
    tienda: string
    proveedor: string
    total: number
  }[]
}
