import { useEffect, useRef, type KeyboardEvent } from 'react'
import type { InventoryAdjustmentInput } from '@/shared/api/types'
import {
  focusableElements,
  type AdjustmentSeed,
} from '@/features/inventory/adjustmentDialogUtils'
import { AdjustmentConfirmation } from '@/features/inventory/AdjustmentConfirmation'
import { InventoryAdjustmentForm } from '@/features/inventory/InventoryAdjustmentForm'
import { useInventoryAdjustmentDialog } from '@/features/inventory/useInventoryAdjustmentDialog'

export type { AdjustmentSeed } from '@/features/inventory/adjustmentDialogUtils'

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
  const dialogRef = useRef<HTMLElement>(null)
  const initialFocusRef = useRef<HTMLInputElement>(null)
  const adjustment = useInventoryAdjustmentDialog({
    isAdmin,
    warehouseStoreId,
    ...(seed ? { seed } : {}),
    pending,
    error,
    onSubmit,
  })

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    initialFocusRef.current?.focus()

    return () => previousFocus?.focus()
  }, [])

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

        {adjustment.translatedError && (
          <div className="inventory-error" role="alert">
            <strong>{adjustment.translatedError.title}</strong>
            {adjustment.translatedError.details.map((detail, index) => (
              <p key={`${index}-${detail}`}>{detail}</p>
            ))}
          </div>
        )}

        {adjustment.confirmedAdjustment ? (
          <AdjustmentConfirmation
            adjustment={adjustment.confirmedAdjustment}
            {...(adjustment.selectedProduct
              ? { productName: adjustment.selectedProduct.nombre }
              : {})}
            storeLabel={adjustment.storeLabel}
            pending={pending}
            onBack={adjustment.clearConfirmedAdjustment}
            onConfirm={adjustment.confirmAdjustment}
          />
        ) : (
          <InventoryAdjustmentForm
            isAdmin={isAdmin}
            warehouseStoreId={warehouseStoreId}
            storeName={seed?.storeName}
            pending={pending}
            values={adjustment.values}
            fieldErrors={adjustment.fieldErrors}
            productSearch={adjustment.productSearch}
            products={adjustment.products}
            initialFocusRef={initialFocusRef}
            onProductSearchChange={adjustment.handleProductSearchChange}
            onValueChange={adjustment.updateValue}
            onSubmit={adjustment.handleFormSubmit}
            onCancel={onClose}
          />
        )}
      </section>
    </div>
  )
}
