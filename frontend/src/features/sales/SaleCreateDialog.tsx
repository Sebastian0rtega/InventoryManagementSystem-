import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { CurrentUserResponse } from '@/shared/api/types'
import { listCustomers } from '@/features/customers/api'
import { listInventory } from '@/features/inventory/api'
import { StoreSelect } from '@/features/stores/StoreSelect'
import { useStores } from '@/features/stores/useStores'
import { apiErrorMessage } from '@/shared/api/errorMessage'
import { queryKeys } from '@/shared/api/queryKeys'
import { Modal } from '@/shared/ui'
import type { SaleInput } from './types'

type SaleLine = {
  key: number
  productId: string
  quantity: string
}

type SaleCreateDialogProps = {
  user: CurrentUserResponse
  pending: boolean
  error: unknown
  onClose: () => void
  onSubmit: (input: SaleInput) => void
}

const money = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

export function SaleCreateDialog({
  user,
  pending,
  error,
  onClose,
  onSubmit,
}: SaleCreateDialogProps) {
  const isAdmin = user.rol.nombre_rol === 'ADMIN'
  const storesQuery = useStores(isAdmin)
  const [storeId, setStoreId] = useState(String(user.tienda_id))
  const [customerId, setCustomerId] = useState('')
  const [customerSearch, setCustomerSearch] = useState('')
  const [debouncedCustomerSearch, setDebouncedCustomerSearch] = useState('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [lines, setLines] = useState<SaleLine[]>([
    { key: 1, productId: '', quantity: '1' },
  ])
  const [formError, setFormError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const validStoreId = /^\d+$/.test(storeId) && Number(storeId) > 0
  const canLoadInventory = !isAdmin || validStoreId
  const inventoryParams = useMemo(
    () => ({
      page: 1,
      limit: 100,
      ...(isAdmin && validStoreId ? { storeId: Number(storeId) } : {}),
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
    }),
    [debouncedSearch, isAdmin, storeId, validStoreId],
  )
  const customersQuery = useQuery({
    queryKey: queryKeys.customers.list({
      ...(debouncedCustomerSearch ? { q: debouncedCustomerSearch } : {}),
      activo: true,
      page: 1,
      limit: 100,
    }),
    queryFn: async ({ signal }) =>
      (
        await listCustomers(
          {
            ...(debouncedCustomerSearch ? { q: debouncedCustomerSearch } : {}),
            activo: true,
            page: 1,
            limit: 100,
          },
          signal,
        )
      ).data,
  })
  const inventoryQuery = useQuery({
    queryKey: queryKeys.inventory.list(inventoryParams),
    queryFn: async ({ signal }) =>
      (await listInventory(inventoryParams, { signal })).data,
    enabled: canLoadInventory,
  })

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 250)
    return () => window.clearTimeout(timeout)
  }, [search])

  useEffect(() => {
    const timeout = window.setTimeout(
      () => setDebouncedCustomerSearch(customerSearch.trim()),
      250,
    )
    return () => window.clearTimeout(timeout)
  }, [customerSearch])

  const listedInventoryRows = inventoryQuery.data?.data ?? []
  const inventoryRows = listedInventoryRows.filter((row) => row.producto.activo)
  const selectedIds = new Set(lines.map((line) => line.productId).filter(Boolean))
  const selectedLines = lines.map((line) => {
    const item = inventoryRows.find((row) => row.producto_id === Number(line.productId))
    return { line, item, quantity: Number(line.quantity) }
  })
  const estimatedTotal = selectedLines.reduce(
    (total, { item, quantity }) =>
      total + (item ? Number(item.producto.precio_venta) * quantity : 0),
    0,
  )

  function updateLine(key: number, changes: Partial<SaleLine>) {
    setLines((current) =>
      current.map((line) => (line.key === key ? { ...line, ...changes } : line)),
    )
    setFormError(null)
  }

  function handleReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) {
      return
    }

    if (isAdmin && !validStoreId) {
      setFormError('Selecciona una tienda válida.')
      return
    }
    if (
      selectedLines.some(
        ({ item, quantity }) => !item || !Number.isInteger(quantity) || quantity < 1,
      )
    ) {
      setFormError('Selecciona un producto y una cantidad válida para cada línea.')
      return
    }
    if (
      selectedLines.some(({ item, quantity }) => item && quantity > item.stock_actual)
    ) {
      setFormError('La cantidad solicitada supera el stock disponible.')
      return
    }

    setFormError(null)
    setConfirming(true)
  }

  function confirmSale() {
    const items = selectedLines.flatMap(({ item, quantity }) =>
      item ? [{ productId: item.producto_id, quantity }] : [],
    )
    const input: SaleInput = {
      ...(customerId ? { customerId: Number(customerId) } : {}),
      ...(isAdmin ? { storeId: Number(storeId) } : {}),
      items,
    }
    onSubmit(input)
  }

  function close() {
    if (!pending) {
      onClose()
    }
  }

  const selectedStoreName =
    storesQuery.data?.find((store) => store.tienda_id === Number(storeId))?.nombre ??
    user.tienda?.nombre ??
    `Tienda #${storeId}`

  return (
    <Modal
      open
      title="Nueva venta"
      description="El precio y el stock se validarán nuevamente al confirmar."
      onClose={close}
      className="sales-dialog"
    >
      {error !== null && error !== undefined && (
        <div className="management-error" role="alert">
          No se pudo registrar la venta: {apiErrorMessage(error)}
        </div>
      )}
      {formError && (
        <div className="management-error" role="alert">
          {formError}
        </div>
      )}
      {confirming ? (
        <div className="sales-confirmation">
          <h3>Confirma los datos de la venta</h3>
          <p>
            Cliente:{' '}
            {customersQuery.data?.data.find(
              (customer) => customer.cliente_id === Number(customerId),
            )?.nombre ?? 'Venta sin cliente'}
          </p>
          {isAdmin && <p>Tienda: {selectedStoreName}</p>}
          <ul className="sales-confirmation-list">
            {selectedLines.map(({ line, item, quantity }) =>
              item ? (
                <li key={line.key}>
                  {item.producto.nombre} × {quantity} —{' '}
                  {money.format(Number(item.producto.precio_venta) * quantity)}
                </li>
              ) : null,
            )}
          </ul>
          <div className="sales-total">
            <span>Total estimado</span>
            <span>{money.format(estimatedTotal)}</span>
          </div>
          <p>El total final lo calcula y confirma el servidor.</p>
          <div className="management-form-actions">
            <button
              className="secondary-button"
              type="button"
              disabled={pending}
              onClick={() => setConfirming(false)}
            >
              Volver
            </button>
            <button
              className="primary-button"
              type="button"
              disabled={pending}
              onClick={confirmSale}
            >
              {pending ? 'Registrando…' : 'Confirmar venta'}
            </button>
          </div>
        </div>
      ) : (
        <form className="sales-form" onSubmit={handleReview}>
          {isAdmin && (
            <StoreSelect
              className="management-field sales-store-field"
              label="Tienda"
              emptyOptionLabel="Selecciona una tienda"
              required
              value={storeId}
              disabled={pending}
              onChange={(value) => {
                setStoreId(value)
                setLines([{ key: Date.now(), productId: '', quantity: '1' }])
                setFormError(null)
              }}
            />
          )}
          <label className="management-field sales-customer-field">
            <span>Buscar cliente</span>
            <input
              type="search"
              value={customerSearch}
              disabled={pending}
              onChange={(event) => {
                setCustomerSearch(event.target.value)
                setCustomerId('')
              }}
            />
          </label>
          <label className="management-field sales-customer-field">
            <span>Cliente (opcional)</span>
            <select
              value={customerId}
              disabled={pending || customersQuery.isPending || customersQuery.isError}
              onChange={(event) => setCustomerId(event.target.value)}
            >
              <option value="">Venta sin cliente</option>
              {customersQuery.data?.data.map((customer) => (
                <option key={customer.cliente_id} value={customer.cliente_id}>
                  {customer.nombre} · {customer.rut}
                </option>
              ))}
            </select>
            {customersQuery.isError && (
              <span className="management-error" role="alert">
                No se pudieron cargar los clientes.{' '}
                {apiErrorMessage(customersQuery.error)}
              </span>
            )}
            {customersQuery.data?.total === 0 && (
              <span>
                No hay clientes activos. Puedes registrar la venta sin cliente o crear
                uno en la sección Clientes.
              </span>
            )}
          </label>
          <label className="management-field sales-search-field">
            <span>Buscar productos por nombre o SKU</span>
            <input
              type="search"
              value={search}
              disabled={pending || !canLoadInventory}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          {isAdmin && !validStoreId && (
            <p className="management-error" role="status">
              Selecciona una tienda para consultar productos y stock.
            </p>
          )}
          {inventoryQuery.isPending && canLoadInventory && (
            <p role="status">Cargando productos y disponibilidad…</p>
          )}
          {inventoryQuery.isError && (
            <div className="management-error" role="alert">
              No se pudo cargar el inventario: {apiErrorMessage(inventoryQuery.error)}
              <button type="button" onClick={() => void inventoryQuery.refetch()}>
                Reintentar
              </button>
            </div>
          )}
          {inventoryQuery.data && (
            <div className="sale-lines">
              {lines.map((line, index) => {
                const current = inventoryRows.find(
                  (row) => row.producto_id === Number(line.productId),
                )
                return (
                  <div className="sale-line" key={line.key}>
                    <label className="management-field sale-line-product">
                      <span>Producto {index + 1}</span>
                      <select
                        required
                        value={line.productId}
                        disabled={pending || inventoryRows.length === 0}
                        onChange={(event) =>
                          updateLine(line.key, { productId: event.target.value })
                        }
                      >
                        <option value="">Selecciona un producto</option>
                        {inventoryRows.map((row) => {
                          const alreadySelected =
                            selectedIds.has(String(row.producto_id)) &&
                            row.producto_id !== Number(line.productId)
                          return (
                            <option
                              key={row.producto_id}
                              value={row.producto_id}
                              disabled={row.stock_actual <= 0 || alreadySelected}
                            >
                              {row.producto.nombre} · {row.producto.sku} · Stock:{' '}
                              {row.stock_actual} ·{' '}
                              {money.format(Number(row.producto.precio_venta))}
                            </option>
                          )
                        })}
                      </select>
                      {current && (
                        <span>Disponible: {current.stock_actual} unidad(es)</span>
                      )}
                    </label>
                    <label className="management-field sale-line-quantity">
                      <span>Cantidad</span>
                      <input
                        type="number"
                        required
                        min="1"
                        max={current?.stock_actual}
                        step="1"
                        value={line.quantity}
                        disabled={pending}
                        onChange={(event) =>
                          updateLine(line.key, { quantity: event.target.value })
                        }
                      />
                    </label>
                    {lines.length > 1 && (
                      <button
                        className="management-link-button management-danger-button"
                        type="button"
                        disabled={pending}
                        onClick={() =>
                          setLines((currentLines) =>
                            currentLines.filter((item) => item.key !== line.key),
                          )
                        }
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                )
              })}
              {inventoryRows.length === 0 && !inventoryQuery.isPending && (
                <p className="management-error" role="status">
                  No hay productos activos con inventario para esta tienda o búsqueda.
                </p>
              )}
              {inventoryQuery.data.total > listedInventoryRows.length && (
                <p>
                  Hay más productos en el inventario. Usa la búsqueda para encontrarlos.
                </p>
              )}
            </div>
          )}
          <div className="sales-total">
            <span>Total estimado</span>
            <span>{money.format(estimatedTotal)}</span>
          </div>
          <div className="management-form-actions">
            <button
              className="secondary-button"
              type="button"
              disabled={pending}
              onClick={close}
            >
              Cancelar
            </button>
            <button
              className="secondary-button"
              type="button"
              disabled={pending || inventoryRows.length < 2}
              onClick={() =>
                setLines((current) => [
                  ...current,
                  { key: Date.now(), productId: '', quantity: '1' },
                ])
              }
            >
              Agregar producto
            </button>
            <button
              className="primary-button"
              type="submit"
              disabled={
                pending ||
                inventoryQuery.isPending ||
                inventoryQuery.isError ||
                (isAdmin && !validStoreId)
              }
            >
              Revisar venta
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}
