import type { FormEventHandler, RefObject } from 'react'
import type { ActiveProductSummary } from '@/shared/api/types'
import type {
  AdjustmentField,
  FormValues,
} from '@/features/inventory/adjustmentDialogUtils'

type ProductOptions = {
  items: ActiveProductSummary[]
  loading: boolean
  error: boolean
  total: number | undefined
  retry: () => void
}

type InventoryAdjustmentFormProps = {
  isAdmin: boolean
  warehouseStoreId: number
  storeName: string | undefined
  pending: boolean
  values: FormValues
  fieldErrors: Partial<Record<AdjustmentField, string>>
  productSearch: string
  products: ProductOptions
  initialFocusRef: RefObject<HTMLInputElement | null>
  onProductSearchChange: (value: string) => void
  onValueChange: (field: AdjustmentField, value: string) => void
  onSubmit: FormEventHandler<HTMLFormElement>
  onCancel: () => void
}

export function InventoryAdjustmentForm({
  isAdmin,
  warehouseStoreId,
  storeName,
  pending,
  values,
  fieldErrors,
  productSearch,
  products,
  initialFocusRef,
  onProductSearchChange,
  onValueChange,
  onSubmit,
  onCancel,
}: InventoryAdjustmentFormProps) {
  return (
    <form className="adjustment-form" onSubmit={onSubmit} noValidate>
      <div className="inventory-filter">
        <label htmlFor="adjustment-product-search">Buscar producto activo</label>
        <input
          id="adjustment-product-search"
          ref={initialFocusRef}
          type="search"
          value={productSearch}
          disabled={pending}
          onChange={(event) => onProductSearchChange(event.target.value)}
          placeholder="Nombre o SKU"
        />
      </div>

      <div className="inventory-filter">
        <label htmlFor="adjustment-product">Producto activo</label>
        <select
          id="adjustment-product"
          value={values.productId}
          aria-invalid={Boolean(fieldErrors.productId)}
          aria-describedby={
            fieldErrors.productId ? 'adjustment-product-error' : undefined
          }
          disabled={products.loading || products.error || pending}
          onChange={(event) => onValueChange('productId', event.target.value)}
        >
          <option value="">Selecciona un producto</option>
          {products.items.map((product) => (
            <option key={product.producto_id} value={product.producto_id}>
              {product.nombre} · {product.sku}
            </option>
          ))}
        </select>
        {fieldErrors.productId && (
          <span id="adjustment-product-error" className="adjustment-field-error">
            {fieldErrors.productId}
          </span>
        )}
        {products.loading && <span role="status">Cargando productos activos…</span>}
        {products.error && (
          <span className="adjustment-field-error" role="alert">
            No se pudieron cargar los productos activos.{' '}
            <button type="button" onClick={products.retry}>
              Reintentar
            </button>
          </span>
        )}
        {products.total === 0 && products.items.length === 0 && (
          <span>No hay productos activos para seleccionar.</span>
        )}
        {products.total !== undefined && products.total > products.items.length && (
          <span>Hay más productos. Busca por nombre o SKU para encontrarlos.</span>
        )}
      </div>

      {isAdmin ? (
        <label className="inventory-filter">
          <span>ID de tienda</span>
          <input
            type="number"
            min="1"
            step="1"
            value={values.storeId}
            disabled={pending}
            aria-invalid={Boolean(fieldErrors.storeId)}
            aria-describedby={
              fieldErrors.storeId ? 'adjustment-store-error' : undefined
            }
            onChange={(event) => onValueChange('storeId', event.target.value)}
          />
          {fieldErrors.storeId && (
            <span id="adjustment-store-error" className="adjustment-field-error">
              {fieldErrors.storeId}
            </span>
          )}
        </label>
      ) : (
        <p className="adjustment-store-note">
          La operación se aplicará a tu tienda asignada (ID {warehouseStoreId}
          {storeName ? ` · ${storeName}` : ''}).
        </p>
      )}

      <label className="inventory-filter">
        <span>Tipo de movimiento</span>
        <select
          value={values.tipo}
          disabled={pending}
          onChange={(event) => onValueChange('tipo', event.target.value)}
        >
          <option value="ENTRADA">ENTRADA</option>
          <option value="SALIDA">SALIDA</option>
        </select>
      </label>

      <label className="inventory-filter">
        <span>Cantidad</span>
        <input
          type="number"
          min="1"
          step="1"
          value={values.cantidad}
          disabled={pending}
          aria-invalid={Boolean(fieldErrors.cantidad)}
          aria-describedby={
            fieldErrors.cantidad ? 'adjustment-quantity-error' : undefined
          }
          onChange={(event) => onValueChange('cantidad', event.target.value)}
        />
        {fieldErrors.cantidad && (
          <span id="adjustment-quantity-error" className="adjustment-field-error">
            {fieldErrors.cantidad}
          </span>
        )}
      </label>

      <div className="inventory-filter">
        <label htmlFor="adjustment-reason">Motivo</label>
        <textarea
          id="adjustment-reason"
          rows={3}
          value={values.motivo}
          disabled={pending}
          aria-invalid={Boolean(fieldErrors.motivo)}
          aria-describedby={fieldErrors.motivo ? 'adjustment-reason-error' : undefined}
          onChange={(event) => onValueChange('motivo', event.target.value)}
        />
        {fieldErrors.motivo && (
          <span id="adjustment-reason-error" className="adjustment-field-error">
            {fieldErrors.motivo}
          </span>
        )}
        <span>{values.motivo.trim().length}/255 caracteres</span>
      </div>

      <div className="adjustment-actions">
        <button
          className="secondary-button"
          type="button"
          disabled={pending}
          onClick={onCancel}
        >
          Cancelar
        </button>
        <button
          className="primary-button"
          type="submit"
          disabled={pending || products.loading || products.error}
        >
          {pending
            ? 'Guardando…'
            : values.tipo === 'SALIDA'
              ? 'Continuar'
              : 'Registrar entrada'}
        </button>
      </div>
    </form>
  )
}
