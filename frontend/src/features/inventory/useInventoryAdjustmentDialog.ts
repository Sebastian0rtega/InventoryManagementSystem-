import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listActiveProducts } from '@/features/inventory/api'
import { useStores } from '@/features/stores/useStores'
import {
  adjustmentError,
  adjustmentFormSchema,
  positiveIntegerField,
  type AdjustmentSeed,
  type AdjustmentField,
  type FormValues,
} from '@/features/inventory/adjustmentDialogUtils'
import { queryKeys } from '@/shared/api/queryKeys'
import type { InventoryAdjustmentInput } from '@/shared/api/types'

type UseInventoryAdjustmentDialogOptions = {
  isAdmin: boolean
  warehouseStoreId: number
  seed?: AdjustmentSeed
  pending: boolean
  error: unknown
  onSubmit: (input: InventoryAdjustmentInput) => void
}

export function useInventoryAdjustmentDialog({
  isAdmin,
  warehouseStoreId,
  seed,
  pending,
  error,
  onSubmit,
}: UseInventoryAdjustmentDialogOptions) {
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
  const submitLock = useRef(false)
  const normalizedSearch = productSearch.trim()
  const productsQuery = useQuery({
    queryKey: queryKeys.products.active(normalizedSearch),
    queryFn: async ({ signal }) =>
      (await listActiveProducts(normalizedSearch, { signal })).data,
  })
  const storesQuery = useStores(isAdmin)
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
    if (!pending) {
      submitLock.current = false
    }
  }, [pending])

  function updateValue(field: AdjustmentField, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }

  function handleProductSearchChange(value: string) {
    setProductSearch(value)
    updateValue('productId', '')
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
        errors.storeId = 'Selecciona una tienda.'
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

  const selectedProduct = products.find(
    (product) => product.producto_id === Number(values.productId),
  )
  const selectedStore = storesQuery.data?.find(
    (store) => store.tienda_id === Number(values.storeId),
  )
  const storeLabel = isAdmin
    ? (selectedStore?.nombre ?? seed?.storeName ?? `Tienda #${values.storeId || '—'}`)
    : (seed?.storeName ?? `Tienda asignada (#${warehouseStoreId})`)

  return {
    values,
    fieldErrors,
    productSearch,
    products: {
      items: products,
      loading: productsQuery.isPending,
      error: productsQuery.isError,
      total: productsQuery.data?.total,
      retry: () => void productsQuery.refetch(),
    },
    confirmedAdjustment,
    translatedError: error ? adjustmentError(error) : null,
    selectedProduct,
    storeLabel,
    updateValue,
    handleProductSearchChange,
    handleFormSubmit,
    confirmAdjustment: () => {
      if (confirmedAdjustment) {
        submit(confirmedAdjustment)
      }
    },
    clearConfirmedAdjustment: () => setConfirmedAdjustment(null),
  }
}
