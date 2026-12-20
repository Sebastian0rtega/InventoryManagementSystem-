import Decimal from "decimal.js";
import ExcelJS from "exceljs";
import { Op, type WhereOptions } from "sequelize";
import {
  Cliente,
  Compra,
  Inventario,
  Producto,
  Proveedor,
  Rol,
  Tienda,
  Usuario,
  Venta,
} from "../models";
import { UnauthorizedError } from "../utils/errors";
import { ROLES, type JwtPayload } from "./authService";
import { calcularEstado, type EstadoStock } from "./inventoryService";
import type { DashboardQuery } from "../validators/dashboard";

export interface DashboardFilters {
  storeId: number | null;
  storeName: string | null;
  from: string | null;
  to: string | null;
}

export interface SalesMetrics {
  count: number;
  totalAmount: number;
  averageTicket: number;
}

export interface PurchasesMetrics {
  count: number;
  totalAmount: number;
}

export interface InventoryMetrics {
  totalItems: number;
  totalUnits: number;
  normalCount: number;
  lowCount: number;
  outCount: number;
}

export interface UsersMetrics {
  total: number;
  active: number;
  inactive: number;
}

export interface DailySeriesPoint {
  date: string;
  salesTotal: number;
  purchasesTotal: number;
}

export interface LowStockItem {
  inventario_id: number;
  producto_id: number;
  producto: string;
  sku: string;
  tienda_id: number;
  tienda: string;
  cantidad: number;
  stock_minimo: number;
  status: Exclude<EstadoStock, "NORMAL">;
}

export interface RecentSaleItem {
  venta_id: number;
  fecha_venta: string;
  tienda: string;
  cliente: string;
  total: number;
}

export interface RecentPurchaseItem {
  compra_id: number;
  fecha_compra: string;
  tienda: string;
  proveedor: string;
  numero_documento: string;
  total: number;
}

export interface DashboardSummary {
  filters: DashboardFilters;
  sales: SalesMetrics | null;
  purchases: PurchasesMetrics | null;
  inventory: InventoryMetrics;
  users: UsersMetrics | null;
  series: DailySeriesPoint[];
  lowStockItems: LowStockItem[];
  recentSales: RecentSaleItem[];
  recentPurchases: RecentPurchaseItem[];
}

function toIsoDateKey(dateValue: Date | string): string {
  const date = dateValue instanceof Date ? dateValue : new Date(dateValue);
  return date.toISOString().slice(0, 10);
}

function buildDateRange(
  from?: string,
  to?: string,
): Record<symbol, Date> | undefined {
  if (!from && !to) {
    return undefined;
  }
  const range: Record<symbol, Date> = {};
  if (from) {
    range[Op.gte] = new Date(`${from}T00:00:00.000Z`);
  }
  if (to) {
    range[Op.lte] = new Date(`${to}T23:59:59.999Z`);
  }
  return range;
}

async function resolveScope(query: DashboardQuery, userPayload: JwtPayload) {
  const usuario = await Usuario.findByPk(userPayload.id);
  if (!usuario || !usuario.activo) {
    throw new UnauthorizedError("Usuario no autenticado o inactivo.");
  }

  const isAdmin = userPayload.rol === ROLES.ADMIN;
  const canViewSales = isAdmin || userPayload.rol === ROLES.SELLER;
  const canViewPurchases = isAdmin || userPayload.rol === ROLES.WAREHOUSE;
  const effectiveStoreId = isAdmin ? (query.storeId ?? null) : usuario.tienda_id;

  let storeName: string | null = null;
  if (effectiveStoreId !== null) {
    const store = await Tienda.findByPk(effectiveStoreId);
    storeName = store?.nombre ?? null;
  }

  return {
    isAdmin,
    canViewSales,
    canViewPurchases,
    effectiveStoreId,
    filters: {
      storeId: effectiveStoreId,
      storeName,
      from: query.from ?? null,
      to: query.to ?? null,
    } satisfies DashboardFilters,
  };
}

async function loadScopedData(query: DashboardQuery, userPayload: JwtPayload) {
  const scope = await resolveScope(query, userPayload);
  const dateRange = buildDateRange(query.from, query.to);

  const storeWhere: WhereOptions =
    scope.effectiveStoreId !== null ? { tienda_id: scope.effectiveStoreId } : {};

  const salesWhere: WhereOptions = {
    ...storeWhere,
    ...(dateRange ? { fecha_venta: dateRange } : {}),
  };

  const purchasesWhere: WhereOptions = {
    ...storeWhere,
    ...(dateRange ? { fecha_compra: dateRange } : {}),
  };

  const [salesRows, purchaseRows, inventoryRows, userRows] = await Promise.all([
    scope.canViewSales
      ? Venta.findAll({
          where: salesWhere,
          include: [
            { model: Tienda, as: "tienda", attributes: ["tienda_id", "nombre"] },
            { model: Cliente, as: "cliente", attributes: ["cliente_id", "nombre"] },
          ],
          order: [["fecha_venta", "DESC"]],
        })
      : Promise.resolve(null),
    scope.canViewPurchases
      ? Compra.findAll({
          where: purchasesWhere,
          include: [
            { model: Tienda, as: "tienda", attributes: ["tienda_id", "nombre"] },
            { model: Proveedor, as: "proveedor", attributes: ["proveedor_id", "nombre"] },
          ],
          order: [["fecha_compra", "DESC"]],
        })
      : Promise.resolve(null),
    Inventario.findAll({
      where: storeWhere,
      include: [
        { model: Tienda, as: "tienda", attributes: ["tienda_id", "nombre"] },
        { model: Producto, as: "producto", attributes: ["producto_id", "nombre", "sku"] },
      ],
      order: [["cantidad", "ASC"]],
    }),
    scope.isAdmin
      ? Usuario.findAll({
          where: storeWhere,
          include: [
            { model: Rol, as: "rol", attributes: ["rol_id", "nombre_rol"] },
            { model: Tienda, as: "tienda", attributes: ["tienda_id", "nombre"] },
          ],
          order: [["usuario_id", "ASC"]],
        })
      : Promise.resolve(null),
  ]);

  return { scope, salesRows, purchaseRows, inventoryRows, userRows };
}

function buildSummaryFromData(
  data: Awaited<ReturnType<typeof loadScopedData>>,
): DashboardSummary {
  const { scope, salesRows, purchaseRows, inventoryRows, userRows } = data;
  const seriesMap = new Map<string, { sales: Decimal; purchases: Decimal }>();

  let sales: SalesMetrics | null = null;
  const recentSales: RecentSaleItem[] = [];
  if (salesRows !== null) {
    let salesTotal = new Decimal(0);
    for (const sale of salesRows) {
      const amount = new Decimal(sale.total);
      salesTotal = salesTotal.plus(amount);
      const key = toIsoDateKey(sale.fecha_venta);
      const bucket = seriesMap.get(key) ?? {
        sales: new Decimal(0),
        purchases: new Decimal(0),
      };
      bucket.sales = bucket.sales.plus(amount);
      seriesMap.set(key, bucket);
    }
    const count = salesRows.length;
    sales = {
      count,
      totalAmount: salesTotal.toDecimalPlaces(2).toNumber(),
      averageTicket:
        count > 0 ? salesTotal.div(count).toDecimalPlaces(2).toNumber() : 0,
    };
    for (const sale of salesRows.slice(0, 5)) {
      recentSales.push({
        venta_id: sale.venta_id,
        fecha_venta: toIsoDateKey(sale.fecha_venta),
        tienda: sale.tienda?.nombre ?? `Tienda #${sale.tienda_id}`,
        cliente: sale.cliente?.nombre ?? "Venta sin cliente",
        total: new Decimal(sale.total).toDecimalPlaces(2).toNumber(),
      });
    }
  }

  let purchases: PurchasesMetrics | null = null;
  const recentPurchases: RecentPurchaseItem[] = [];
  if (purchaseRows !== null) {
    let purchasesTotal = new Decimal(0);
    for (const purchase of purchaseRows) {
      const amount = new Decimal(purchase.total);
      purchasesTotal = purchasesTotal.plus(amount);
      const key = toIsoDateKey(purchase.fecha_compra);
      const bucket = seriesMap.get(key) ?? {
        sales: new Decimal(0),
        purchases: new Decimal(0),
      };
      bucket.purchases = bucket.purchases.plus(amount);
      seriesMap.set(key, bucket);
    }
    purchases = {
      count: purchaseRows.length,
      totalAmount: purchasesTotal.toDecimalPlaces(2).toNumber(),
    };
    for (const purchase of purchaseRows.slice(0, 5)) {
      recentPurchases.push({
        compra_id: purchase.compra_id,
        fecha_compra: toIsoDateKey(purchase.fecha_compra),
        tienda: purchase.tienda?.nombre ?? `Tienda #${purchase.tienda_id}`,
        proveedor: purchase.proveedor?.nombre ?? `Proveedor #${purchase.proveedor_id}`,
        numero_documento: purchase.numero_documento,
        total: new Decimal(purchase.total).toDecimalPlaces(2).toNumber(),
      });
    }
  }

  let totalUnits = 0;
  let normalCount = 0;
  let lowCount = 0;
  let outCount = 0;
  const lowStockItems: LowStockItem[] = [];

  for (const item of inventoryRows) {
    totalUnits += item.cantidad;
    const status = calcularEstado(item.cantidad, item.stock_minimo);
    if (status === "OUT") {
      outCount += 1;
    } else if (status === "LOW") {
      lowCount += 1;
    } else {
      normalCount += 1;
    }
    if (status !== "NORMAL" && lowStockItems.length < 10) {
      lowStockItems.push({
        inventario_id: item.inventario_id,
        producto_id: item.producto_id,
        producto: item.producto?.nombre ?? `Producto #${item.producto_id}`,
        sku: item.producto?.sku ?? "—",
        tienda_id: item.tienda_id,
        tienda: item.tienda?.nombre ?? `Tienda #${item.tienda_id}`,
        cantidad: item.cantidad,
        stock_minimo: item.stock_minimo,
        status,
      });
    }
  }

  const users: UsersMetrics | null =
    userRows !== null
      ? {
          total: userRows.length,
          active: userRows.filter((u) => u.activo).length,
          inactive: userRows.filter((u) => !u.activo).length,
        }
      : null;

  const series: DailySeriesPoint[] = Array.from(seriesMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, bucket]) => ({
      date,
      salesTotal: bucket.sales.toDecimalPlaces(2).toNumber(),
      purchasesTotal: bucket.purchases.toDecimalPlaces(2).toNumber(),
    }));

  return {
    filters: scope.filters,
    sales,
    purchases,
    inventory: {
      totalItems: inventoryRows.length,
      totalUnits,
      normalCount,
      lowCount,
      outCount,
    },
    users,
    series,
    lowStockItems,
    recentSales,
    recentPurchases,
  };
}

function styleHeaderRow(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF245C3B" },
  };
  row.alignment = { vertical: "middle" };
  row.height = 22;
}

export async function getDashboardSummary(
  query: DashboardQuery,
  userPayload: JwtPayload,
): Promise<DashboardSummary> {
  const data = await loadScopedData(query, userPayload);
  return buildSummaryFromData(data);
}

export async function buildDashboardExcel(
  query: DashboardQuery,
  userPayload: JwtPayload,
): Promise<{ buffer: Buffer; filename: string }> {
  const data = await loadScopedData(query, userPayload);
  const summary = buildSummaryFromData(data);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Inventory Management System";
  workbook.created = new Date();

  const summarySheet = workbook.addWorksheet("Resumen", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  summarySheet.columns = [
    { header: "Indicador", key: "label", width: 32 },
    { header: "Valor", key: "value", width: 28 },
  ];
  styleHeaderRow(summarySheet.getRow(1));
  summarySheet.addRow({
    label: "Tienda",
    value: summary.filters.storeName ?? "Todas las tiendas",
  });
  summarySheet.addRow({
    label: "Desde",
    value: summary.filters.from ?? "Sin límite",
  });
  summarySheet.addRow({
    label: "Hasta",
    value: summary.filters.to ?? "Sin límite",
  });
  if (summary.sales) {
    summarySheet.addRow({ label: "Cantidad de ventas", value: summary.sales.count });
    summarySheet.addRow({ label: "Total ventas", value: summary.sales.totalAmount });
    summarySheet.addRow({
      label: "Ticket promedio",
      value: summary.sales.averageTicket,
    });
  }
  if (summary.purchases) {
    summarySheet.addRow({
      label: "Cantidad de compras",
      value: summary.purchases.count,
    });
    summarySheet.addRow({
      label: "Total compras",
      value: summary.purchases.totalAmount,
    });
  }
  summarySheet.addRow({
    label: "Ítems en inventario",
    value: summary.inventory.totalItems,
  });
  summarySheet.addRow({
    label: "Unidades totales",
    value: summary.inventory.totalUnits,
  });
  summarySheet.addRow({
    label: "Stock normal",
    value: summary.inventory.normalCount,
  });
  summarySheet.addRow({
    label: "Stock bajo (LOW)",
    value: summary.inventory.lowCount,
  });
  summarySheet.addRow({
    label: "Sin stock (OUT)",
    value: summary.inventory.outCount,
  });
  if (summary.users) {
    summarySheet.addRow({ label: "Total usuarios", value: summary.users.total });
    summarySheet.addRow({ label: "Usuarios activos", value: summary.users.active });
    summarySheet.addRow({
      label: "Usuarios inactivos",
      value: summary.users.inactive,
    });
  }

  if (data.salesRows !== null) {
    const salesSheet = workbook.addWorksheet("Ventas", {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    salesSheet.columns = [
      { header: "ID", key: "id", width: 10 },
      { header: "Fecha", key: "date", width: 14 },
      { header: "Tienda", key: "store", width: 24 },
      { header: "Cliente", key: "customer", width: 28 },
      { header: "Total", key: "total", width: 16, style: { numFmt: "#,##0.00" } },
    ];
    styleHeaderRow(salesSheet.getRow(1));
    for (const sale of data.salesRows) {
      salesSheet.addRow({
        id: sale.venta_id,
        date: toIsoDateKey(sale.fecha_venta),
        store: sale.tienda?.nombre ?? `Tienda #${sale.tienda_id}`,
        customer: sale.cliente?.nombre ?? "Venta sin cliente",
        total: new Decimal(sale.total).toDecimalPlaces(2).toNumber(),
      });
    }
  }

  if (data.purchaseRows !== null) {
    const purchasesSheet = workbook.addWorksheet("Compras", {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    purchasesSheet.columns = [
      { header: "ID", key: "id", width: 10 },
      { header: "Fecha", key: "date", width: 14 },
      { header: "Tienda", key: "store", width: 24 },
      { header: "Proveedor", key: "supplier", width: 28 },
      { header: "Documento", key: "document", width: 20 },
      { header: "Total", key: "total", width: 16, style: { numFmt: "#,##0.00" } },
    ];
    styleHeaderRow(purchasesSheet.getRow(1));
    for (const purchase of data.purchaseRows) {
      purchasesSheet.addRow({
        id: purchase.compra_id,
        date: toIsoDateKey(purchase.fecha_compra),
        store: purchase.tienda?.nombre ?? `Tienda #${purchase.tienda_id}`,
        supplier: purchase.proveedor?.nombre ?? `Proveedor #${purchase.proveedor_id}`,
        document: purchase.numero_documento,
        total: new Decimal(purchase.total).toDecimalPlaces(2).toNumber(),
      });
    }
  }

  const inventorySheet = workbook.addWorksheet("Inventario", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  inventorySheet.columns = [
    { header: "ID", key: "id", width: 10 },
    { header: "SKU", key: "sku", width: 18 },
    { header: "Producto", key: "product", width: 32 },
    { header: "Tienda", key: "store", width: 24 },
    { header: "Stock actual", key: "stock", width: 14 },
    { header: "Stock mínimo", key: "minStock", width: 14 },
    { header: "Estado", key: "status", width: 12 },
  ];
  styleHeaderRow(inventorySheet.getRow(1));
  for (const item of data.inventoryRows) {
    inventorySheet.addRow({
      id: item.inventario_id,
      sku: item.producto?.sku ?? "—",
      product: item.producto?.nombre ?? `Producto #${item.producto_id}`,
      store: item.tienda?.nombre ?? `Tienda #${item.tienda_id}`,
      stock: item.cantidad,
      minStock: item.stock_minimo,
      status: calcularEstado(item.cantidad, item.stock_minimo),
    });
  }

  if (data.userRows !== null) {
    const usersSheet = workbook.addWorksheet("Usuarios", {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    usersSheet.columns = [
      { header: "ID", key: "id", width: 10 },
      { header: "Nombre", key: "name", width: 28 },
      { header: "Correo", key: "email", width: 30 },
      { header: "Rol", key: "role", width: 14 },
      { header: "Tienda", key: "store", width: 24 },
      { header: "Estado", key: "status", width: 12 },
    ];
    styleHeaderRow(usersSheet.getRow(1));
    for (const user of data.userRows) {
      usersSheet.addRow({
        id: user.usuario_id,
        name: user.nombre,
        email: user.email,
        role: user.rol?.nombre_rol ?? `Rol #${user.rol_id}`,
        store: user.tienda?.nombre ?? `Tienda #${user.tienda_id}`,
        status: user.activo ? "Activo" : "Inactivo",
      });
    }
  }

  const rawBuffer = await workbook.xlsx.writeBuffer();
  const stamp = new Date().toISOString().slice(0, 10);
  return {
    buffer: Buffer.from(rawBuffer),
    filename: `reporte-inventario-${stamp}.xlsx`,
  };
}
