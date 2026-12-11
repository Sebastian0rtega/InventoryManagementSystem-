import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useSession } from '@/features/auth/sessionContext'
import {
  customersApi,
  createPurchase,
  createSale,
  listPurchases,
  listSales,
  suppliersApi,
  type PurchaseInput,
  type PurchaseRecord,
  type SaleInput,
  type SaleRecord,
} from '@/features/management/api'
import { listActiveProducts } from '@/features/inventory/api'
import { queryKeys } from '@/shared/api/queryKeys'

type TransactionKind = 'sales' | 'purchases'
type CartLine = {
  productId: number
  name: string
  sku: string
  quantity: number
  unitCost?: number
}
type Transaction = SaleRecord | PurchaseRecord

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado.'
}

function currency(value: string | number) {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 2,
  }).format(Number(value))
}

function isSale(record: Transaction): record is SaleRecord {
  return 'venta_id' in record
}

export function TransactionsPage({ kind }: { kind: TransactionKind }) {
  const { user } = useSession()
  const isSalePage = kind === 'sales'
  const isAdmin = user?.rol.nombre_rol === 'ADMIN'
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [productSearch, setProductSearch] = useState('')
  const [relatedSearch, setRelatedSearch] = useState('')
  const [selectedProduct, setSelectedProduct] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unitCost, setUnitCost] = useState('')
  const [cart, setCart] = useState<CartLine[]>([])
  const [cartError, setCartError] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [storeId, setStoreId] = useState(user?.tienda_id ? String(user.tienda_id) : '')
  const [documentType, setDocumentType] =
    useState<PurchaseInput['documentType']>('FACTURA')
  const [documentNumber, setDocumentNumber] = useState('')
  const [paymentMethod, setPaymentMethod] =
    useState<PurchaseInput['paymentMethod']>('TRANSFERENCIA')
  const [created, setCreated] = useState<Transaction | null>(null)

  const listKey = isSalePage
    ? queryKeys.management.sales
    : queryKeys.management.purchases
  const relatedKey = isSalePage
    ? queryKeys.management.customers
    : queryKeys.management.suppliers

  const listQuery = useQuery({
    queryKey: [...listKey, page],
    queryFn: async ({ signal }) =>
      isSalePage
        ? (await listSales({ page, limit: 10 }, { signal })).data
        : (await listPurchases({ page, limit: 10 }, { signal })).data,
  })
  const productQuery = useQuery({
    queryKey: queryKeys.products.active(productSearch),
    queryFn: async ({ signal }) =>
      (await listActiveProducts(productSearch, { signal })).data,
    enabled: showForm,
  })
  const relatedQuery = useQuery({
    queryKey: [...relatedKey, 'active-options', relatedSearch],
    queryFn: async ({ signal }) =>
      isSalePage
        ? (
            await customersApi.list(
              {
                ...(relatedSearch.trim() ? { q: relatedSearch.trim() } : {}),
                activo: true,
                limit: 100,
              },
              { signal },
            )
          ).data
        : (
            await suppliersApi.list(
              {
                ...(relatedSearch.trim() ? { q: relatedSearch.trim() } : {}),
                activo: true,
                limit: 100,
              },
              { signal },
            )
          ).data,
    enabled: showForm,
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      if (cart.length === 0) {
        throw new Error('Agrega al menos un producto a la operación.')
      }
      if (isSalePage) {
        const input: SaleInput = {
          ...(customerId ? { customerId: Number(customerId) } : {}),
          ...(isAdmin && storeId ? { storeId: Number(storeId) } : {}),
          items: cart.map(({ productId, quantity: count }) => ({
            productId,
            quantity: count,
          })),
        }
        return (await createSale(input)).data
      }
      if (!supplierId || !documentNumber.trim()) {
        throw new Error('Selecciona un proveedor e ingresa el número del documento.')
      }
      if (!isAdmin && !user?.tienda_id) {
        throw new Error('Tu usuario no tiene una tienda asignada.')
      }
      const selectedStoreId = isAdmin ? Number(storeId) : user.tienda_id
      if (!Number.isInteger(selectedStoreId) || selectedStoreId <= 0) {
        throw new Error('Ingresa un ID de tienda válido.')
      }
      if (cart.some((line) => !line.unitCost || line.unitCost <= 0)) {
        throw new Error('Cada producto debe tener un costo unitario mayor que cero.')
      }
      const input: PurchaseInput = {
        supplierId: Number(supplierId),
        storeId: selectedStoreId,
        documentType,
        documentNumber: documentNumber.trim(),
        paymentMethod,
        items: cart.map(({ productId, quantity: count, unitCost: cost }) => ({
          productId,
          quantity: count,
          unitCost: cost ?? 0,
        })),
      }
      return (await createPurchase(input)).data
    },
    onSuccess: async (record) => {
      setCreated(record)
      setCart([])
      setCustomerId('')
      setSupplierId('')
      setDocumentNumber('')
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: listKey,
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all }),
      ])
    },
  })

  const products = productQuery.data?.items ?? []
  const relatedRecords = relatedQuery.data?.data ?? []

  function addProduct() {
    const productId = Number(selectedProduct)
    const product = products.find((item) => item.producto_id === productId)
    const count = Number(quantity)
    const cost = Number(unitCost)
    if (!product || !Number.isInteger(count) || count <= 0) {
      setCartError('Selecciona un producto e ingresa una cantidad válida.')
      return
    }
    if (!isSalePage && (!Number.isFinite(cost) || cost <= 0)) {
      setCartError('Ingresa un costo unitario mayor que cero.')
      return
    }
    if (cart.some((line) => line.productId === productId)) {
      setCartError('Ese producto ya está en la lista. Modifica su línea actual.')
      return
    }
    setCart((lines) => [
      ...lines,
      {
        productId,
        name: product.nombre,
        sku: product.sku,
        quantity: count,
        ...(!isSalePage ? { unitCost: cost } : {}),
      },
    ])
    setSelectedProduct('')
    setQuantity('1')
    setUnitCost('')
    setCartError('')
  }

  function startCreate() {
    setCreated(null)
    setCart([])
    setCartError('')
    setCustomerId('')
    setSupplierId('')
    setDocumentNumber('')
    createMutation.reset()
    setShowForm(true)
  }

  function closeForm() {
    if (!createMutation.isPending) {
      setShowForm(false)
      setCart([])
      setCartError('')
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setCartError('')
    createMutation.mutate()
  }

  const title = isSalePage ? 'Ventas' : 'Compras'
  const error = productQuery.error ?? relatedQuery.error

  return (
    <section className="management-page" aria-labelledby="transaction-title">
      <header className="management-heading">
        <div>
          <span className="management-overline">OPERACIONES</span>
          <h1 id="transaction-title">{title}</h1>
          <p>
            {isSalePage
              ? 'Registra ventas; el stock se valida y descuenta de forma atómica.'
              : 'Registra compras; el stock aumenta al confirmar la operación.'}
          </p>
        </div>
        <button className="management-button" type="button" onClick={startCreate}>
          Nueva {isSalePage ? 'venta' : 'compra'}
        </button>
      </header>

      {created && (
        <div className="management-feedback" role="status">
          {isSale(created)
            ? `Venta #${created.venta_id} registrada por ${currency(created.total)}.`
            : `Compra #${created.compra_id} registrada por ${currency(created.total)}.`}
        </div>
      )}

      {showForm && (
        <form className="management-card management-page" onSubmit={submit}>
          <div className="management-heading">
            <div>
              <h2>Nueva {isSalePage ? 'venta' : 'compra'}</h2>
              <p>Revisa los productos y cantidades antes de confirmar.</p>
            </div>
            <button
              className="management-button management-button-secondary"
              type="button"
              disabled={createMutation.isPending}
              onClick={closeForm}
            >
              Cerrar
            </button>
          </div>

          <div className="management-form-grid">
            {isSalePage ? (
              <>
                <label className="management-field">
                  Buscar cliente
                  <input
                    type="search"
                    value={relatedSearch}
                    onChange={(event) => {
                      setRelatedSearch(event.target.value)
                      setCustomerId('')
                    }}
                  />
                </label>
                <label className="management-field">
                  Cliente (opcional)
                  <select
                    value={customerId}
                    disabled={relatedQuery.isPending || relatedQuery.isError}
                    onChange={(event) => setCustomerId(event.target.value)}
                  >
                    <option value="">Venta sin cliente</option>
                    {relatedRecords.map((record) => (
                      <option key={record.cliente_id} value={record.cliente_id}>
                        {record.nombre} · {record.rut}
                      </option>
                    ))}
                  </select>
                </label>
                {isAdmin ? (
                  <label className="management-field">
                    ID de tienda (opcional)
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={storeId}
                      onChange={(event) => setStoreId(event.target.value)}
                    />
                  </label>
                ) : (
                  <p className="management-muted">
                    La venta se asociará a tu tienda asignada.
                  </p>
                )}
              </>
            ) : (
              <>
                <label className="management-field">
                  Buscar proveedor
                  <input
                    type="search"
                    value={relatedSearch}
                    onChange={(event) => {
                      setRelatedSearch(event.target.value)
                      setSupplierId('')
                    }}
                  />
                </label>
                <label className="management-field">
                  Proveedor
                  <select
                    required
                    value={supplierId}
                    disabled={relatedQuery.isPending || relatedQuery.isError}
                    onChange={(event) => setSupplierId(event.target.value)}
                  >
                    <option value="">Selecciona un proveedor</option>
                    {relatedRecords.map((record) => (
                      <option key={record.proveedor_id} value={record.proveedor_id}>
                        {record.nombre} · {record.rut}
                      </option>
                    ))}
                  </select>
                </label>
                {isAdmin ? (
                  <label className="management-field">
                    ID de tienda
                    <input
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={storeId}
                      onChange={(event) => setStoreId(event.target.value)}
                    />
                  </label>
                ) : (
                  <p className="management-muted">
                    La compra se registrará en tu tienda asignada (ID {user?.tienda_id}
                    ).
                  </p>
                )}
                <label className="management-field">
                  Tipo de documento
                  <select
                    value={documentType}
                    onChange={(event) =>
                      setDocumentType(
                        event.target.value as PurchaseInput['documentType'],
                      )
                    }
                  >
                    <option value="FACTURA">Factura</option>
                    <option value="BOLETA">Boleta</option>
                    <option value="GUIA_DESPACHO">Guía de despacho</option>
                    <option value="OTRO">Otro</option>
                  </select>
                </label>
                <label className="management-field">
                  Número de documento
                  <input
                    required
                    maxLength={50}
                    value={documentNumber}
                    onChange={(event) => setDocumentNumber(event.target.value)}
                  />
                </label>
                <label className="management-field">
                  Método de pago
                  <select
                    value={paymentMethod}
                    onChange={(event) =>
                      setPaymentMethod(
                        event.target.value as PurchaseInput['paymentMethod'],
                      )
                    }
                  >
                    <option value="TRANSFERENCIA">Transferencia</option>
                    <option value="EFECTIVO">Efectivo</option>
                    <option value="DEBITO">Débito</option>
                    <option value="CREDITO">Crédito</option>
                    <option value="OTRO">Otro</option>
                  </select>
                </label>
              </>
            )}
          </div>

          {(relatedQuery.isError || productQuery.isError) && (
            <div className="management-feedback" role="alert">
              No se pudieron cargar las opciones requeridas.{' '}
              {errorText(relatedQuery.error ?? productQuery.error)}
            </div>
          )}
          {relatedQuery.data && relatedQuery.data.total > relatedRecords.length && (
            <p className="management-muted">
              Hay más resultados. Busca por nombre o RUT para acotar la lista.
            </p>
          )}

          <div className="management-toolbar">
            <label className="management-field">
              Buscar producto activo
              <input
                type="search"
                value={productSearch}
                placeholder="Nombre o SKU"
                onChange={(event) => {
                  setProductSearch(event.target.value)
                  setSelectedProduct('')
                }}
              />
            </label>
            <label className="management-field">
              Producto
              <select
                value={selectedProduct}
                disabled={productQuery.isPending || productQuery.isError}
                onChange={(event) => setSelectedProduct(event.target.value)}
              >
                <option value="">Selecciona un producto</option>
                {products.map((product) => (
                  <option
                    key={product.producto_id}
                    value={product.producto_id}
                    disabled={cart.some(
                      (line) => line.productId === product.producto_id,
                    )}
                  >
                    {product.nombre} · {product.sku}
                  </option>
                ))}
              </select>
            </label>
            <label className="management-field">
              Cantidad
              <input
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              />
            </label>
            {!isSalePage && (
              <label className="management-field">
                Costo unitario
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={unitCost}
                  onChange={(event) => setUnitCost(event.target.value)}
                />
              </label>
            )}
            <button
              className="management-button management-button-secondary"
              type="button"
              disabled={productQuery.isPending || productQuery.isError}
              onClick={addProduct}
            >
              Agregar ítem
            </button>
          </div>

          {productQuery.data && productQuery.data.total > products.length && (
            <p className="management-muted">
              Hay más productos activos. Escribe nombre o SKU para acotar la búsqueda.
            </p>
          )}
          {cartError && (
            <div className="management-feedback" role="alert">
              {cartError}
            </div>
          )}
          {error && (
            <div className="management-feedback" role="alert">
              {errorText(error)}
            </div>
          )}

          {cart.length === 0 ? (
            <p className="management-empty">
              Agrega productos para preparar la operación.
            </p>
          ) : (
            <div className="management-table-wrap">
              <table className="management-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>SKU</th>
                    <th>Cantidad</th>
                    {!isSalePage && <th>Costo unitario</th>}
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((line) => (
                    <tr key={line.productId}>
                      <td>{line.name}</td>
                      <td>{line.sku}</td>
                      <td>{line.quantity}</td>
                      {!isSalePage && <td>{currency(line.unitCost ?? 0)}</td>}
                      <td>
                        <button
                          className="management-button management-button-secondary"
                          type="button"
                          onClick={() =>
                            setCart((lines) =>
                              lines.filter((item) => item.productId !== line.productId),
                            )
                          }
                        >
                          Quitar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {createMutation.error && (
            <div className="management-feedback" role="alert">
              No se pudo registrar la operación. {errorText(createMutation.error)}
            </div>
          )}
          <div className="management-actions">
            <button
              className="management-button"
              type="submit"
              disabled={createMutation.isPending || cart.length === 0}
            >
              {createMutation.isPending
                ? 'Registrando…'
                : `Confirmar ${isSalePage ? 'venta' : 'compra'}`}
            </button>
            <button
              className="management-button management-button-secondary"
              type="button"
              disabled={createMutation.isPending}
              onClick={closeForm}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {listQuery.isError && (
        <div className="management-feedback" role="alert">
          No se pudo cargar el historial. {errorText(listQuery.error)}
          <button
            className="management-button management-button-secondary"
            type="button"
            onClick={() => void listQuery.refetch()}
          >
            Reintentar
          </button>
        </div>
      )}
      {listQuery.isPending && <p role="status">Cargando historial…</p>}
      {listQuery.data && (
        <>
          {listQuery.data.data.length === 0 ? (
            <div className="management-card management-empty">
              Todavía no hay {isSalePage ? 'ventas' : 'compras'} registradas.
            </div>
          ) : (
            <div className="management-table-wrap">
              <table className="management-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>{isSalePage ? 'Cliente' : 'Proveedor / documento'}</th>
                    <th>Tienda</th>
                    <th>Artículos</th>
                    <th>Total</th>
                    <th>Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {listQuery.data.data.map((record) => {
                    const recordId = isSale(record) ? record.venta_id : record.compra_id
                    const details = record.detalles ?? []
                    return (
                      <tr key={recordId}>
                        <td>#{recordId}</td>
                        <td>
                          {isSale(record)
                            ? (record.cliente?.nombre ?? 'Venta sin cliente')
                            : `${record.proveedor?.nombre ?? `Proveedor #${record.proveedor_id}`} · ${record.numero_documento}`}
                        </td>
                        <td>
                          {record.tienda?.nombre ?? `Tienda #${record.tienda_id}`}
                        </td>
                        <td>{details.length}</td>
                        <td>{currency(record.total)}</td>
                        <td>
                          <details>
                            <summary>Ver ítems</summary>
                            {details.length === 0 ? (
                              <p className="management-muted">
                                La API no incluyó el detalle en este listado.
                              </p>
                            ) : (
                              <ul className="management-items">
                                {details.map((detail, index) => (
                                  <li key={`${detail.producto_id}-${index}`}>
                                    <span>
                                      {detail.producto?.nombre ??
                                        `Producto #${detail.producto_id}`}
                                      {' · '} {detail.cantidad} unidad(es)
                                    </span>
                                    <span className="management-muted">
                                      {currency(
                                        'precio_venta' in detail
                                          ? detail.precio_venta
                                          : detail.precio_compra,
                                      )}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </details>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          <nav
            className="management-pagination"
            aria-label={`Paginación del historial de ${title.toLowerCase()}`}
          >
            <span>
              Página {listQuery.data.page}; {listQuery.data.total} registros
            </span>
            <div className="management-actions">
              <button
                className="management-button management-button-secondary"
                type="button"
                disabled={page <= 1 || listQuery.isFetching}
                onClick={() => setPage((value) => value - 1)}
              >
                Anterior
              </button>
              <button
                className="management-button management-button-secondary"
                type="button"
                disabled={page >= listQuery.data.totalPages || listQuery.isFetching}
                onClick={() => setPage((value) => value + 1)}
              >
                Siguiente
              </button>
            </div>
          </nav>
        </>
      )}
    </section>
  )
}
