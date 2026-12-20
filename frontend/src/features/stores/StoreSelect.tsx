import { useId } from 'react'
import { apiErrorMessage } from '@/shared/api/errorMessage'
import { useStores } from './useStores'

type StoreSelectProps = {
  id?: string
  value: string
  onChange: (value: string) => void
  label?: string
  emptyOptionLabel?: string
  required?: boolean
  disabled?: boolean
  className?: string
  hint?: string
  error?: string
  errorId?: string
}

export function StoreSelect({
  id,
  value,
  onChange,
  label = 'Tienda',
  emptyOptionLabel = 'Selecciona una tienda',
  required = false,
  disabled = false,
  className = 'management-field',
  hint,
  error,
  errorId,
}: StoreSelectProps) {
  const generatedId = useId()
  const hintId = useId()
  const localErrorId = useId()
  const selectId = id ?? generatedId
  const resolvedErrorId = errorId ?? localErrorId
  const storesQuery = useStores()
  const stores = Array.isArray(storesQuery.data) ? storesQuery.data : []

  const hasCurrentValueInOptions =
    value === '' || stores.some((store) => String(store.tienda_id) === value)

  const describedBy = [hint ? hintId : undefined, error ? resolvedErrorId : undefined]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={className}>
      <label htmlFor={selectId}>{label}</label>
      <select
        id={selectId}
        value={value}
        required={required}
        disabled={disabled || storesQuery.isPending}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy || undefined}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">
          {storesQuery.isPending ? 'Cargando tiendas…' : emptyOptionLabel}
        </option>
        {!hasCurrentValueInOptions && value !== '' && (
          <option value={value}>Tienda #{value}</option>
        )}
        {stores.map((store) => (
          <option key={store.tienda_id} value={store.tienda_id}>
            {store.nombre}
          </option>
        ))}
      </select>
      {hint && (
        <small id={hintId} className="management-field-hint">
          {hint}
        </small>
      )}
      {error && (
        <span id={resolvedErrorId} className="adjustment-field-error">
          {error}
        </span>
      )}
      {storesQuery.isError && (
        <span className="management-error" role="alert">
          No se pudieron cargar las tiendas: {apiErrorMessage(storesQuery.error)}{' '}
          <button type="button" onClick={() => void storesQuery.refetch()}>
            Reintentar
          </button>
        </span>
      )}
    </div>
  )
}
