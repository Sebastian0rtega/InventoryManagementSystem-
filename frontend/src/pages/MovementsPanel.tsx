import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getInventoryMovements } from '@/features/inventory/api'
import {
  errorMessage,
  formatDate,
  movementLabel,
  type InventoryItem,
} from '@/pages/inventoryPageUtils'
import { queryKeys } from '@/shared/api/queryKeys'
import type { InventoryMovementParams } from '@/shared/api/types'

type MovementsPanelProps = {
  item: InventoryItem
  pageSize: number
  onClose: () => void
}

export function MovementsPanel({ item, pageSize, onClose }: MovementsPanelProps) {
  const params: InventoryMovementParams = useMemo(
    () => ({ page: 1, limit: pageSize }),
    [pageSize],
  )
  const query = useQuery({
    queryKey: queryKeys.inventory.movements(item.inventario_id, params),
    queryFn: async ({ signal }) =>
      (await getInventoryMovements(item.inventario_id, params, { signal })).data,
  })

  return (
    <section className="movements-panel" aria-labelledby="movements-title">
      <div className="movements-heading">
        <div>
          <span className="inventory-overline">BITÁCORA</span>
          <h2 id="movements-title">
            {item.producto.nombre} · {item.tienda.nombre}
          </h2>
        </div>
        <button className="secondary-button" type="button" onClick={onClose}>
          Cerrar
        </button>
      </div>

      {query.isPending && <p role="status">Cargando movimientos…</p>}
      {query.isError && (
        <div className="inventory-error" role="alert">
          <p>{errorMessage(query.error)}</p>
          <button type="button" onClick={() => void query.refetch()}>
            Reintentar
          </button>
        </div>
      )}
      {query.data && query.data.data.length === 0 && (
        <p className="inventory-empty">Este registro todavía no tiene movimientos.</p>
      )}
      {query.data && query.data.data.length > 0 && (
        <div className="inventory-table-scroll">
          <table className="inventory-table movements-table">
            <thead>
              <tr>
                <th scope="col">Fecha</th>
                <th scope="col">Movimiento</th>
                <th scope="col">Cantidad</th>
                <th scope="col">Motivo</th>
                <th scope="col">Usuario</th>
              </tr>
            </thead>
            <tbody>
              {query.data.data.map((movement) => (
                <tr key={movement.movimiento_id}>
                  <td>{formatDate(movement.created_at)}</td>
                  <td>{movementLabel(movement)}</td>
                  <td>{movement.cantidad}</td>
                  <td>{movement.motivo ?? '—'}</td>
                  <td>{movement.usuario?.nombre ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
