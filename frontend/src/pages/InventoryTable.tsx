import { statusLabel, type InventoryItem } from '@/pages/inventoryPageUtils'

type InventoryTableProps = {
  items: InventoryItem[]
  canSeeMovements: boolean
  canAdjust: boolean
  onShowMovements: (item: InventoryItem) => void
  onAdjust: (item: InventoryItem) => void
}

export function InventoryTable({
  items,
  canSeeMovements,
  canAdjust,
  onShowMovements,
  onAdjust,
}: InventoryTableProps) {
  return (
    <div className="inventory-table-scroll">
      <table className="inventory-table">
        <thead>
          <tr>
            <th scope="col">Producto</th>
            <th scope="col">SKU</th>
            <th scope="col">Tienda</th>
            <th scope="col">Stock actual</th>
            <th scope="col">Stock mínimo</th>
            <th scope="col">Estado</th>
            {canSeeMovements && <th scope="col">Movimientos</th>}
            {canAdjust && <th scope="col">Ajuste</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.inventario_id}>
              <th className="inventory-product" scope="row">
                {item.producto.nombre}
              </th>
              <td>{item.producto.sku}</td>
              <td>{item.tienda.nombre}</td>
              <td>{item.stock_actual}</td>
              <td>{item.stock_minimo}</td>
              <td>
                <span
                  className={`inventory-status inventory-status-${item.status.toLowerCase()}`}
                >
                  {statusLabel(item.status)}
                </span>
              </td>
              {canSeeMovements && (
                <td>
                  <button
                    className="inventory-link-button"
                    type="button"
                    onClick={() => onShowMovements(item)}
                  >
                    Ver movimientos
                  </button>
                </td>
              )}
              {canAdjust && (
                <td>
                  <button
                    className="inventory-link-button"
                    type="button"
                    disabled={!item.producto.activo}
                    title={
                      item.producto.activo
                        ? undefined
                        : 'No se puede ajustar un producto inactivo.'
                    }
                    onClick={() => onAdjust(item)}
                  >
                    Ajustar
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
