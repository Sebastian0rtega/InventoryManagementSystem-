import type { InventoryAdjustmentInput } from '@/shared/api/types'

type AdjustmentConfirmationProps = {
  adjustment: InventoryAdjustmentInput
  productName?: string
  storeLabel: string
  pending: boolean
  onBack: () => void
  onConfirm: () => void
}

export function AdjustmentConfirmation({
  adjustment,
  productName,
  storeLabel,
  pending,
  onBack,
  onConfirm,
}: AdjustmentConfirmationProps) {
  return (
    <div className="adjustment-confirmation">
      <p>
        Confirma la salida de <strong>{adjustment.cantidad}</strong> unidad(es) de{' '}
        <strong>{productName ?? 'el producto seleccionado'}</strong> en{' '}
        <strong>{storeLabel}</strong>.
      </p>
      <p>El sistema no permitirá que el stock quede bajo cero.</p>
      <div className="adjustment-actions">
        <button
          className="secondary-button"
          type="button"
          disabled={pending}
          onClick={onBack}
        >
          Volver
        </button>
        <button
          className="primary-button"
          type="button"
          disabled={pending}
          onClick={onConfirm}
        >
          {pending ? 'Guardando…' : 'Confirmar salida'}
        </button>
      </div>
    </div>
  )
}
