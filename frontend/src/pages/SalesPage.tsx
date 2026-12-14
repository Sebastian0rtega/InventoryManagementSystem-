import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSession } from '@/features/auth/sessionContext'
import { SaleCreateDialog } from '@/features/sales/SaleCreateDialog'
import { SaleDetailsDialog } from '@/features/sales/SaleDetailsDialog'
import { createSale, listSales } from '@/features/sales/api'
import type { Sale } from '@/features/sales/types'
import { apiErrorMessage } from '@/shared/api/errorMessage'
import { queryKeys } from '@/shared/api/queryKeys'
import { Pagination, Table, type TableColumn, useToast } from '@/shared/ui'
import './ManagementPages.css'

const pageLimit = 20
const money = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

export function SalesPage() {
  const { user } = useSession()
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null)
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const listParams = { page, limit: pageLimit }
  const salesQuery = useQuery({
    queryKey: queryKeys.sales.list(listParams),
    queryFn: async ({ signal }) => (await listSales(listParams, signal)).data,
  })
  const saleMutation = useMutation({
    mutationFn: (input: Parameters<typeof createSale>[0]) => createSale(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.sales.lists() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.inventory.lists() }),
      ])
      setCreateOpen(false)
      showToast('Venta registrada correctamente.', 'success')
    },
  })

  const columns: TableColumn<Sale>[] = [
    {
      key: 'id',
      header: 'Venta',
      render: (sale) => `#${sale.venta_id}`,
    },
    {
      key: 'date',
      header: 'Fecha',
      render: (sale) => new Date(sale.fecha_venta).toLocaleString('es-CL'),
    },
    {
      key: 'customer',
      header: 'Cliente',
      render: (sale) => sale.cliente?.nombre ?? 'Venta sin cliente',
    },
    {
      key: 'store',
      header: 'Tienda',
      render: (sale) => sale.tienda?.nombre ?? `ID ${sale.tienda_id}`,
    },
    {
      key: 'total',
      header: 'Total',
      render: (sale) => money.format(Number(sale.total)),
    },
    {
      key: 'details',
      header: 'Detalle',
      render: (sale) => (
        <button
          className="management-link-button"
          type="button"
          onClick={() => setSelectedSale(sale)}
        >
          Ver detalle
        </button>
      ),
    },
  ]

  return (
    <section className="management-page" aria-labelledby="sales-title">
      <header className="management-heading">
        <div>
          <span className="inventory-overline">OPERACIONES</span>
          <h1 id="sales-title">Ventas</h1>
          <p>Registra ventas con control de stock y consulta su historial.</p>
        </div>
        <div className="management-row-actions">
          <Link className="secondary-button" to="/customers">
            Clientes
          </Link>
          <button
            className="primary-button"
            type="button"
            onClick={() => {
              saleMutation.reset()
              setCreateOpen(true)
            }}
          >
            Nueva venta
          </button>
        </div>
      </header>

      <p className="management-result-count">
        {salesQuery.data ? `${salesQuery.data.total} venta(s)` : 'Historial de ventas'}
      </p>

      {salesQuery.isPending && <p role="status">Cargando ventas…</p>}
      {salesQuery.isError && (
        <div className="management-error" role="alert">
          <p>No se pudieron cargar las ventas: {apiErrorMessage(salesQuery.error)}</p>
          <button type="button" onClick={() => void salesQuery.refetch()}>
            Reintentar
          </button>
        </div>
      )}
      {salesQuery.data && (
        <>
          <Table
            columns={columns}
            rows={salesQuery.data.data}
            getRowKey={(sale) => sale.venta_id}
            caption="Historial de ventas"
            emptyMessage="Aún no hay ventas registradas."
          />
          <Pagination
            page={salesQuery.data.page}
            totalPages={salesQuery.data.totalPages}
            label="Paginación de ventas"
            onPageChange={(nextPage) =>
              setSearchParams((current) => {
                const next = new URLSearchParams(current)
                next.set('page', String(nextPage))
                return next
              })
            }
          />
        </>
      )}

      {createOpen && user && (
        <SaleCreateDialog
          user={user}
          pending={saleMutation.isPending}
          error={saleMutation.error}
          onClose={() => {
            setCreateOpen(false)
            saleMutation.reset()
          }}
          onSubmit={(input) => saleMutation.mutate(input)}
        />
      )}

      {selectedSale && (
        <SaleDetailsDialog sale={selectedSale} onClose={() => setSelectedSale(null)} />
      )}
    </section>
  )
}
