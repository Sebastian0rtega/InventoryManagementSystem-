import {
  pageSizes,
  positiveInteger,
  statuses,
  statusLabel,
  type ResolvedInventoryParams,
} from '@/pages/inventoryPageUtils'

type InventoryFiltersProps = {
  params: ResolvedInventoryParams
  searchValue: string
  canSelectStore: boolean
  onSearchChange: (value: string) => void
  onFilterChange: (changes: Record<string, string | number | undefined>) => void
}

export function InventoryFilters({
  params,
  searchValue,
  canSelectStore,
  onSearchChange,
  onFilterChange,
}: InventoryFiltersProps) {
  const selectablePageSizes = [...new Set([...pageSizes, params.limit])].sort(
    (left, right) => left - right,
  )

  return (
    <section className="inventory-filters" aria-label="Filtros de inventario">
      <label className="inventory-filter inventory-search">
        <span>Buscar producto o SKU</span>
        <input
          type="search"
          maxLength={100}
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Nombre, SKU o código de barras"
        />
      </label>

      {canSelectStore && (
        <label className="inventory-filter inventory-store-filter">
          <span>ID de tienda</span>
          <input
            type="number"
            min="1"
            value={params.storeId ?? ''}
            onChange={(event) =>
              onFilterChange({ storeId: positiveInteger(event.target.value) })
            }
            placeholder="Todas"
          />
        </label>
      )}

      <label className="inventory-filter">
        <span>Estado</span>
        <select
          value={params.status ?? ''}
          onChange={(event) =>
            onFilterChange({ status: event.target.value || undefined })
          }
        >
          <option value="">Todos</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {statusLabel(status)}
            </option>
          ))}
        </select>
      </label>

      <label className="inventory-filter">
        <span>Ordenar por stock</span>
        <select
          value={params.sort ?? ''}
          onChange={(event) =>
            onFilterChange({ sort: event.target.value || undefined })
          }
        >
          <option value="">Predeterminado</option>
          <option value="stock_actual">Menor a mayor</option>
          <option value="-stock_actual">Mayor a menor</option>
        </select>
      </label>

      <label className="inventory-filter inventory-limit-filter">
        <span>Por página</span>
        <select
          value={params.limit}
          onChange={(event) => onFilterChange({ limit: Number(event.target.value) })}
        >
          {selectablePageSizes.map((limit) => (
            <option key={limit} value={limit}>
              {limit}
            </option>
          ))}
        </select>
      </label>
    </section>
  )
}
