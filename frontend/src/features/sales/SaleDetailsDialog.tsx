import { useQuery } from '@tanstack/react-query'
import { getSale } from '@/features/sales/api'
import { apiErrorMessage } from '@/shared/api/errorMessage'
import { queryKeys } from '@/shared/api/queryKeys'
import { Modal } from '@/shared/ui'
import type { Sale } from './types'

const money = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

type SaleDetailsDialogProps = {
  sale: Sale
  onClose: () => void
}

export function SaleDetailsDialog({ sale, onClose }: SaleDetailsDialogProps) {
  const saleQuery = useQuery({
    queryKey: queryKeys.sales.detail(sale.venta_id),
    queryFn: async ({ signal }) => (await getSale(sale.venta_id, signal)).data,
  })

  return (
    <Modal
      open
      title={`Venta #${sale.venta_id}`}
      description="Detalle de la operación registrada."
      onClose={onClose}
      className="sales-dialog"
    >
      {saleQuery.isPending && <p role="status">Cargando detalle…</p>}
      {saleQuery.isError && (
        <div className="management-error" role="alert">
          No se pudo cargar el detalle: {apiErrorMessage(saleQuery.error)}
          <button type="button" onClick={() => void saleQuery.refetch()}>
            Reintentar
          </button>
        </div>
      )}
      {saleQuery.data && (
        <div className="sales-confirmation">
          <p>
            <strong>Fecha:</strong>{' '}
            {new Date(saleQuery.data.fecha_venta).toLocaleString('es-CL')}
          </p>
          <p>
            <strong>Cliente:</strong>{' '}
            {saleQuery.data.cliente?.nombre ?? 'Venta sin cliente'}
          </p>
          <p>
            <strong>Tienda:</strong>{' '}
            {saleQuery.data.tienda?.nombre ?? `ID ${saleQuery.data.tienda_id}`}
          </p>
          <p>
            <strong>Vendedor:</strong> {saleQuery.data.usuario?.nombre ?? '—'}
          </p>
          <table className="sale-detail-list">
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Cantidad</th>
                <th scope="col">Precio</th>
                <th scope="col">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {saleQuery.data.detalles?.map((detail) => (
                <tr key={detail.detalle_venta_id}>
                  <td>{detail.producto?.nombre ?? `Producto ${detail.producto_id}`}</td>
                  <td>{detail.cantidad}</td>
                  <td>{money.format(Number(detail.precio_venta))}</td>
                  <td>{money.format(Number(detail.subtotal))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="sales-total">
            <span>Total</span>
            <span>{money.format(Number(saleQuery.data.total))}</span>
          </div>
        </div>
      )}
    </Modal>
  )
}
