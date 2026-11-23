import { useQuery } from '@tanstack/react-query'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { listActiveProducts } from '@/features/inventory/api'
import { queryKeys } from '@/shared/api/queryKeys'
import type { ActiveProductSummary, InventoryAdjustmentInput } from '@/shared/api/types'
import { AdjustmentConfirmation } from '@/features/inventory/AdjustmentConfirmation'
import {
  adjustmentError,
  adjustmentFormSchema,
  focusableElements,
  positiveIntegerField,
  type AdjustmentField,
  type FormValues,
} from '@/features/inventory/adjustmentDialogUtils'
import { InventoryAdjustmentForm } from '@/features/inventory/InventoryAdjustmentForm'

export type AdjustmentSeed = {
  product?: ActiveProductSummary
  storeId?: number
  storeName?: string
}

type InventoryAdjustmentDialogProps = {
  isAdmin: boolean
  warehouseStoreId: number
  seed?: AdjustmentSeed
  pending: boolean
  error: unknown
  onSubmit: (input: InventoryAdjustmentInput) => void
  onClose: () => void
}

export function InventoryAdjustmentDialog({
  isAdmin,
  warehouseStoreId,
  seed,
  pending,
  error,
  onSubmit,
  onClose,
}: InventoryAdjustmentDialogProps) {
  const [values, setValues] = useState<FormValues>({
    productId: seed?.product?.activo ? String(seed.product.producto_id) : '',
    storeId: seed?.storeId ? String(seed.storeId) : '',
    tipo: 'ENTRADA',
    cantidad: '',
    motivo: '',
  })
  const [productSearch, setProductSearch] = useState('')
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<AdjustmentField, string>>
  >({})
  const [confirmedAdjustment, setConfirmedAdjustment] =
    useState<InventoryAdjustmentInput | null>(null)
  const dialogRef = useRef<HTMLElement>(null)
  const initialFocusRef = useRef<HTMLInputElement>(null)
  const submitLock = useRef(false)
  const normalizedSearch = productSearch.trim()
  const productsQuery = useQuery({
    queryKey: queryKeys.products.active(normalizedSearch),
    queryFn: async ({ signal }) =>
      (await listActiveProducts(normalizedSearch, { signal })).data,
  })

  const seedProduct = seed?.product
  const products = useMemo(() => {
    const activeProducts =
      productsQuery.data?.items.filter((product) => product.activo) ?? []
    const seedMatchesSearch =
      !normalizedSearch ||
      [seedProduct?.nombre, seedProduct?.sku].some((value) =>
        value?.toLocaleLowerCase().includes(normalizedSearch.toLocaleLowerCase()),
      )
    if (
      seedProduct?.activo &&
      seedMatchesSearch &&
      !activeProducts.some((product) => product.producto_id === seedProduct.producto_id)
    ) {
      return [seedProduct, ...activeProducts]
    }
    return activeProducts
  }, [normalizedSearch, productsQuery.data, seedProduct])

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    initialFocusRef.current?.focus()

    return () => previousFocus?.focus()
  }, [])

  useEffect(() => {
    if (!pending) {
      submitLock.current = false
    }
  }, [pending])

  function updateValue(field: AdjustmentField, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }

  function submit(input: InventoryAdjustmentInput) {
    if (pending || submitLock.current) {
      return
    }
    submitLock.current = true
    onSubmit(input)
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || submitLock.current) {
      return
    }

    setFieldErrors({})
    const parsed = adjustmentFormSchema.safeParse(values)
    const errors: Partial<Record<AdjustmentField, string>> = {}

    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0]
        if (
          (field === 'productId' ||
            field === 'tipo' ||
            field === 'cantidad' ||
            field === 'motivo') &&
          !errors[field]
        ) {
          errors[field] = issue.message
        }
      }
    }

    let storeId: number | undefined
    if (isAdmin) {
      const parsedStoreId = positiveIntegerField.safeParse(values.storeId)
      if (!parsedStoreId.success) {
        errors.storeId = 'Ingresa un ID de tienda entero positivo.'
      } else {
        storeId = parsedStoreId.data
      }
    }

    if (!parsed.success || Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    const adjustment: InventoryAdjustmentInput = {
      productId: parsed.data.productId,
      tipo: parsed.data.tipo,
      cantidad: parsed.data.cantidad,
      motivo: parsed.data.motivo,
      ...(isAdmin && storeId !== undefined ? { storeId } : {}),
    }

    if (adjustment.tipo === 'SALIDA') {
      setConfirmedAdjustment(adjustment)
      return
    }

    submit(adjustment)
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      if (!pending) {
        onClose()
      }
      return
    }
    if (event.key !== 'Tab' || !dialogRef.current) {
      return
    }

    const focusable = focusableElements(dialogRef.current)
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (!first || !last) {
      event.preventDefault()
      dialogRef.current.focus()
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const translatedError = error ? adjustmentError(error) : null
  const selectedProduct = products.find(
    (product) => product.producto_id === Number(values.productId),
  )
  const storeLabel = isAdmin
    ? `Tienda #${values.storeId || '—'}`
    : (seed?.storeName ?? `Tienda asignada (#${warehouseStoreId})`)

  return (
    <div
      className="adjustment-backdrop"
      onMouseDown={(event) => {
        if (!pending && event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <section
        ref={dialogRef}
        className="adjustment-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="adjustment-dialog-title"
        tabIndex={-1}
        onKeyDown={handleDialogKeyDown}
      >
        <header className="adjustment-dialog-heading">
          <div>
            <span className="inventory-overline">MOVIMIENTO MANUAL</span>
            <h2 id="adjustment-dialog-title">Ajustar stock</h2>
          </div>
          <button
            className="secondary-button"
            type="button"
            aria-label="Cerrar ajuste"
            disabled={pending}
            onClick={onClose}
          >
            Cerrar
          </button>
        </header>

        {translatedError && (
          <div className="inventory-error" role="alert">
            <strong>{translatedError.title}</strong>
            {translatedError.details.map((detail, index) => (
              <p key={`${index}-${detail}`}>{detail}</p>
            ))}
          </div>
        )}

        {confirmedAdjustment ? (
          <AdjustmentConfirmation
            adjustment={confirmedAdjustment}
            {...(selectedProduct ? { productName: selectedProduct.nombre } : {})}
            storeLabel={storeLabel}
            pending={pending}
            onBack={() => setConfirmedAdjustment(null)}
            onConfirm={() => submit(confirmedAdjustment)}
          />
        ) : (
          <InventoryAdjustmentForm
            isAdmin={isAdmin}
            warehouseStoreId={warehouseStoreId}
            storeName={seed?.storeName}
            pending={pending}
            values={values}
            fieldErrors={fieldErrors}
            productSearch={productSearch}
            products={{
              items: products,
              loading: productsQuery.isPending,
              error: productsQuery.isError,
              total: productsQuery.data?.total,
              retry: () => void productsQuery.refetch(),
            }}
            initialFocusRef={initialFocusRef}
            onProductSearchChange={(value) => {
              setProductSearch(value)
              updateValue('productId', '')
            }}
            onValueChange={updateValue}
            onSubmit={handleFormSubmit}
            onCancel={onClose}
          />
        )}
      </section>
    </div>
  )
}
