import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useSession } from '@/features/auth/sessionContext'
import { listActiveProducts } from '@/features/inventory/api'
import { createPurchase, listPurchases } from '@/features/purchases/api'
import type { Purchase, PurchaseInput } from '@/features/purchases/types'
import { listSuppliers } from '@/features/suppliers/api'
import { StoreSelect } from '@/features/stores/StoreSelect'
import { useStores } from '@/features/stores/useStores'
import { apiErrorMessage } from '@/shared/api/errorMessage'
import { queryKeys } from '@/shared/api/queryKeys'
import { Modal, Pagination, Table, type TableColumn, useToast } from '@/shared/ui'
import './ManagementPages.css'

const pageLimit = 20
const money = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

type PurchaseLine = {
  productId: number
  quantity: number
  unitCost: number
}

export function PurchasesPage() {
  const { user } = useSession()
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null)
  const [supplierId, setSupplierId] = useState(0)
  const [storeId, setStoreId] = useState(user?.tienda_id ?? 1)
  const [documentType, setDocumentType] =
    useState<Purchase['tipo_documento']>('FACTURA')
  const [documentNumber, setDocumentNumber] = useState('')
  const [paymentMethod, setPaymentMethod] =
    useState<Purchase['metodo_pago']>('TRANSFERENCIA')
  const [lines, setLines] = useState<PurchaseLine[]>([
    { productId: 0, quantity: 1, unitCost: 0 },
  ])
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const listParams = useMemo(() => ({ page, limit: pageLimit }), [page])

  const purchasesQuery = useQuery({
    queryKey: queryKeys.purchases.list(listParams),
    queryFn: async ({ signal }) => (await listPurchases(listParams, signal)).data,
  })
  const suppliersQuery = useQuery({
    queryKey: queryKeys.suppliers.list({ activo: true, limit: 100 }),
    queryFn: async ({ signal }) =>
      (await listSuppliers({ activo: true, limit: 100 }, signal)).data,
  })
  const storesQuery = useStores()
  const assignedStoreName =
    user?.tienda?.nombre ??
    storesQuery.data?.find((store) => store.tienda_id === storeId)?.nombre ??
    `Tienda #${storeId}`
  const productsQuery = useQuery({
    queryKey: queryKeys.products.active(''),
    queryFn: async ({ signal }) => (await listActiveProducts('', { signal })).data,
  })
  const purchaseMutation = useMutation({
    mutationFn: (input: PurchaseInput) => createPurchase(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.purchases.lists() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.inventory.lists() }),
      ])
      setCreateOpen(false)
      showToast('Compra registrada correctamente.', 'success')
    },
  })

  const columns: TableColumn<Purchase>[] = [
    { key: 'id', header: 'Compra', render: (purchase) => `#${purchase.compra_id}` },
    {
      key: 'document',
      header: 'Documento',
      render: (purchase) => `${purchase.tipo_documento} ${purchase.numero_documento}`,
    },
    {
      key: 'supplier',
      header: 'Proveedor',
      render: (purchase) => purchase.proveedor?.nombre ?? `ID ${purchase.proveedor_id}`,
    },
    {
      key: 'store',
      header: 'Tienda',
      render: (purchase) => purchase.tienda?.nombre ?? `ID ${purchase.tienda_id}`,
    },
    {
      key: 'total',
      header: 'Total',
      render: (purchase) => money.format(Number(purchase.total)),
    },
    {
      key: 'details',
      header: 'Detalle',
      render: (purchase) => (
        <button
          className="management-link-button"
          type="button"
          onClick={() => setSelectedPurchase(purchase)}
        >
          Ver detalle
        </button>
      ),
    },
  ]

  function openCreate() {
    purchaseMutation.reset()
    setSupplierId(0)
    setStoreId(user?.tienda_id ?? 1)
    setDocumentType('FACTURA')
    setDocumentNumber('')
    setPaymentMethod('TRANSFERENCIA')
    setLines([{ productId: 0, quantity: 1, unitCost: 0 }])
    setCreateOpen(true)
  }

  function updateLine(index: number, patch: Partial<PurchaseLine>) {
    setLines((current) =>
      current.map((line, lineIndex) =>
        lineIndex === index ? { ...line, ...patch } : line,
      ),
    )
  }

  function submitPurchase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validLines = lines.filter(
      (line) => line.productId > 0 && line.quantity > 0 && line.unitCost >= 0,
    )
    if (!supplierId || validLines.length !== lines.length) return
    purchaseMutation.mutate({
      supplierId,
      storeId,
      documentType,
      documentNumber: documentNumber.trim(),
      paymentMethod,
      items: validLines,
    })
  }

  return (
    <section className="management-page" aria-labelledby="purchases-title">
      <header className="management-heading">
        <div>
          <span className="inventory-overline">OPERACIONES</span>
          <h1 id="purchases-title">Compras</h1>
          <p>Registra compras y aumenta automáticamente el stock.</p>
        </div>
        <button className="primary-button" type="button" onClick={openCreate}>
          Nueva compra
        </button>
      </header>

      {purchasesQuery.isPending && <p role="status">Cargando compras…</p>}
      {purchasesQuery.isError && (
        <div className="management-error" role="alert">
          <p>
            No se pudieron cargar las compras: {apiErrorMessage(purchasesQuery.error)}
          </p>
          <button type="button" onClick={() => void purchasesQuery.refetch()}>
            Reintentar
          </button>
        </div>
      )}
      {purchasesQuery.data && (
        <>
          <p className="management-result-count">
            {purchasesQuery.data.total} compra(s)
          </p>
          <Table
            columns={columns}
            rows={purchasesQuery.data.data}
            getRowKey={(purchase) => purchase.compra_id}
            caption="Historial de compras"
            emptyMessage="Aún no hay compras registradas."
          />
          <Pagination
            page={purchasesQuery.data.page}
            totalPages={purchasesQuery.data.totalPages}
            label="Paginación de compras"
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

      <Modal
        open={createOpen}
        title="Nueva compra"
        description="La compra ingresará stock y calculará el total en el servidor."
        onClose={() => {
          if (!purchaseMutation.isPending) setCreateOpen(false)
        }}
        className="management-modal"
      >
        <form className="management-form" onSubmit={submitPurchase}>
          {purchaseMutation.error && (
            <div className="management-error" role="alert">
              {apiErrorMessage(purchaseMutation.error)}
            </div>
          )}
          <div className="sales-toolbar">
            <label className="management-field">
              <span>Proveedor</span>
              <select
                required
                value={supplierId}
                onChange={(event) => setSupplierId(Number(event.target.value))}
              >
                <option value={0}>Selecciona un proveedor</option>
                {(suppliersQuery.data?.data ?? []).map((supplier) => (
                  <option key={supplier.proveedor_id} value={supplier.proveedor_id}>
                    {supplier.nombre}
                  </option>
                ))}
              </select>
            </label>
            {user?.rol.nombre_rol === 'WAREHOUSE' ? (
              <label className="management-field">
                <span>Tienda</span>
                <input readOnly value={assignedStoreName} />
              </label>
            ) : (
              <StoreSelect
                label="Tienda"
                emptyOptionLabel="Selecciona una tienda"
                required
                value={storeId > 0 ? String(storeId) : ''}
                disabled={purchaseMutation.isPending}
                onChange={(value) => setStoreId(Number(value))}
              />
            )}
          </div>
          <div className="sales-toolbar">
            <label className="management-field">
              <span>Tipo de documento</span>
              <select
                value={documentType}
                onChange={(event) =>
                  setDocumentType(event.target.value as Purchase['tipo_documento'])
                }
              >
                <option value="FACTURA">Factura</option>
                <option value="BOLETA">Boleta</option>
                <option value="GUIA_DESPACHO">Guía de despacho</option>
                <option value="OTRO">Otro</option>
              </select>
            </label>
            <label className="management-field">
              <span>Número de documento</span>
              <input
                required
                maxLength={100}
                value={documentNumber}
                onChange={(event) => setDocumentNumber(event.target.value)}
              />
            </label>
            <label className="management-field">
              <span>Método de pago</span>
              <select
                value={paymentMethod}
                onChange={(event) =>
                  setPaymentMethod(event.target.value as Purchase['metodo_pago'])
                }
              >
                <option value="TRANSFERENCIA">Transferencia</option>
                <option value="EFECTIVO">Efectivo</option>
                <option value="DEBITO">Débito</option>
                <option value="CREDITO">Crédito</option>
                <option value="OTRO">Otro</option>
              </select>
            </label>
          </div>

          <div className="sale-lines">
            {lines.map((line, index) => (
              <div className="sale-line" key={index}>
                <label className="management-field sale-line-product">
                  <span>Producto {index + 1}</span>
                  <select
                    required
                    value={line.productId}
                    onChange={(event) =>
                      updateLine(index, { productId: Number(event.target.value) })
                    }
                  >
                    <option value={0}>Selecciona un producto</option>
                    {(productsQuery.data?.items ?? []).map((product) => (
                      <option key={product.producto_id} value={product.producto_id}>
                        {product.nombre} · {product.sku}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="management-field sale-line-quantity">
                  <span>Cantidad</span>
                  <input
                    type="number"
                    min={1}
                    required
                    value={line.quantity}
                    onChange={(event) =>
                      updateLine(index, { quantity: Number(event.target.value) })
                    }
                  />
                </label>
                <label className="management-field">
                  <span>Costo unitario</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={line.unitCost}
                    onChange={(event) =>
                      updateLine(index, { unitCost: Number(event.target.value) })
                    }
                  />
                </label>
                {lines.length > 1 && (
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() =>
                      setLines((current) =>
                        current.filter((_, lineIndex) => lineIndex !== index),
                      )
                    }
                  >
                    Quitar
                  </button>
                )}
              </div>
            ))}
            <button
              className="secondary-button"
              type="button"
              onClick={() =>
                setLines((current) => [
                  ...current,
                  { productId: 0, quantity: 1, unitCost: 0 },
                ])
              }
            >
              Agregar producto
            </button>
          </div>

          <div className="management-form-actions">
            <button
              className="secondary-button"
              type="button"
              disabled={purchaseMutation.isPending}
              onClick={() => setCreateOpen(false)}
            >
              Cancelar
            </button>
            <button
              className="primary-button"
              type="submit"
              disabled={
                purchaseMutation.isPending ||
                suppliersQuery.isPending ||
                productsQuery.isPending
              }
            >
              {purchaseMutation.isPending ? 'Registrando…' : 'Registrar compra'}
            </button>
          </div>
        </form>
      </Modal>

      {selectedPurchase && (
        <Modal
          open
          title={`Compra #${selectedPurchase.compra_id}`}
          description={`${selectedPurchase.tipo_documento} ${selectedPurchase.numero_documento}`}
          onClose={() => setSelectedPurchase(null)}
          className="management-modal"
        >
          <Table
            columns={[
              {
                key: 'product',
                header: 'Producto',
                render: (detail) =>
                  detail.producto?.nombre ?? `Producto ${detail.producto_id}`,
              },
              {
                key: 'quantity',
                header: 'Cantidad',
                render: (detail) => detail.cantidad,
              },
              {
                key: 'cost',
                header: 'Costo',
                render: (detail) =>
                  money.format(
                    Number(detail.costo_unitario ?? detail.precio_compra ?? 0),
                  ),
              },
              {
                key: 'subtotal',
                header: 'Subtotal',
                render: (detail) =>
                  detail.subtotal ? money.format(Number(detail.subtotal)) : '—',
              },
            ]}
            rows={selectedPurchase.detalles ?? []}
            getRowKey={(detail) => detail.detalle_compra_id ?? detail.producto_id}
            caption="Detalles de compra"
            emptyMessage="Esta compra no tiene detalles."
          />
          <strong>Total: {money.format(Number(selectedPurchase.total))}</strong>
        </Modal>
      )}
    </section>
  )
}
