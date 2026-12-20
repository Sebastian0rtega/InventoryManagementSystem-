import { useMutation, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useSession } from '@/features/auth/sessionContext'
import { StoreSelect } from '@/features/stores/StoreSelect'
import { getDashboardSummary, downloadDashboardExcel } from '@/features/dashboard/api'
import type { DashboardQuery } from '@/features/dashboard/types'
import { queryKeys } from '@/shared/api/queryKeys'
import './DashboardPage.css'

const money = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})
const number = new Intl.NumberFormat('es-CL')

export function HomePage() {
  const { user } = useSession()
  const [params, setParams] = useSearchParams()
  const query = useMemo<DashboardQuery>(
    () => ({
      storeId: params.has('storeId') ? Number(params.get('storeId')) : undefined,
      from: params.get('from') || undefined,
      to: params.get('to') || undefined,
    }),
    [params],
  )
  const dashboard = useQuery({
    queryKey: queryKeys.dashboard.summary(query),
    queryFn: ({ signal }) => getDashboardSummary(query, signal),
  })
  const exportMutation = useMutation({
    mutationFn: () => downloadDashboardExcel(query),
  })
  const canSelectStore = user?.rol.nombre_rol === 'ADMIN'
  const data = dashboard.data?.data
  const update = (key: string, value: string) =>
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    })

  return (
    <section className="dashboard-page" aria-labelledby="dashboard-title">
      <header className="dashboard-heading">
        <div>
          <span className="inventory-overline">PANEL DE CONTROL</span>
          <h1 id="dashboard-title">Resumen</h1>
          <p>Indicadores actuales de operación e inventario.</p>
        </div>
        <button
          className="primary-button"
          type="button"
          disabled={exportMutation.isPending}
          onClick={() => exportMutation.mutate()}
        >
          {exportMutation.isPending ? 'Preparando…' : 'Exportar Excel'}
        </button>
      </header>
      <div className="dashboard-filters" aria-label="Filtros del dashboard">
        {canSelectStore && (
          <StoreSelect
            value={query.storeId ? String(query.storeId) : ''}
            onChange={(value) => update('storeId', value)}
            emptyOptionLabel="Todas las tiendas"
          />
        )}
        <label>
          Desde
          <input
            aria-label="Desde"
            type="date"
            value={query.from ?? ''}
            max={query.to}
            onChange={(event) => update('from', event.target.value)}
          />
        </label>
        <label>
          Hasta
          <input
            aria-label="Hasta"
            type="date"
            value={query.to ?? ''}
            min={query.from}
            onChange={(event) => update('to', event.target.value)}
          />
        </label>
        {(query.storeId || query.from || query.to) && (
          <button
            className="secondary-button"
            type="button"
            onClick={() => setParams({})}
          >
            Limpiar filtros
          </button>
        )}
      </div>
      {dashboard.isPending && <p role="status">Cargando métricas…</p>}
      {dashboard.isError && (
        <div className="dashboard-error" role="alert">
          <span>No se pudo cargar el resumen.</span>
          <button className="secondary-button" onClick={() => void dashboard.refetch()}>
            Reintentar
          </button>
        </div>
      )}
      {exportMutation.isError && (
        <p className="dashboard-error" role="alert">
          No se pudo descargar el Excel. Intenta nuevamente.
        </p>
      )}
      {data && (
        <>
          <p className="dashboard-scope">
            {data.filters.storeName ?? 'Todas las tiendas'}
            {data.filters.from || data.filters.to
              ? ` · ${data.filters.from ?? '…'} a ${data.filters.to ?? '…'}`
              : ''}
          </p>
          <div className="dashboard-cards">
            {data.sales && (
              <article>
                <span>Ventas</span>
                <strong>{money.format(data.sales.totalAmount)}</strong>
                <small>
                  {number.format(data.sales.count)} operaciones · ticket{' '}
                  {money.format(data.sales.averageTicket)}
                </small>
              </article>
            )}
            {data.purchases && (
              <article>
                <span>Compras</span>
                <strong>{money.format(data.purchases.totalAmount)}</strong>
                <small>{number.format(data.purchases.count)} operaciones</small>
              </article>
            )}
            <article>
              <span>Productos en inventario</span>
              <strong>{number.format(data.inventory.totalItems)}</strong>
              <small>{number.format(data.inventory.totalUnits)} unidades totales</small>
            </article>
            <article>
              <span>Disponibilidad</span>
              <strong>{number.format(data.inventory.normalCount)} normales</strong>
              <small>
                {number.format(data.inventory.lowCount)} bajo mínimo ·{' '}
                {number.format(data.inventory.outCount)} sin stock
              </small>
            </article>
            {data.users && (
              <article>
                <span>Usuarios</span>
                <strong>{number.format(data.users.active)} activos</strong>
                <small>{number.format(data.users.total)} en total</small>
              </article>
            )}
          </div>
          <div className="dashboard-columns">
            <section className="dashboard-card">
              <h2>Movimientos recientes</h2>
              {data.series.length ? (
                <div className="dashboard-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        {data.sales && <th>Ventas</th>}
                        {data.purchases && <th>Compras</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {data.series
                        .slice(-10)
                        .reverse()
                        .map((item) => (
                          <tr key={item.date}>
                            <td>{item.date}</td>
                            {data.sales && <td>{money.format(item.salesTotal)}</td>}
                            {data.purchases && (
                              <td>{money.format(item.purchasesTotal)}</td>
                            )}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>Sin movimientos en este período.</p>
              )}
            </section>
            <section className="dashboard-card">
              <h2>Alertas de stock</h2>
              {data.lowStockItems.length ? (
                <div className="dashboard-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th>Tienda</th>
                        <th>Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.lowStockItems.map((item) => (
                        <tr key={item.inventario_id}>
                          <td>
                            {item.producto}
                            <small>{item.sku}</small>
                          </td>
                          <td>{item.tienda}</td>
                          <td>
                            <span
                              className={`dashboard-badge ${item.status.toLowerCase()}`}
                            >
                              {item.status === 'OUT'
                                ? 'Sin stock'
                                : `${item.cantidad} / ${item.stock_minimo}`}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>Sin alertas de stock.</p>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  )
}
