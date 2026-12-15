import { useState, type FormEvent } from 'react'
import type { Supplier, SupplierInput } from './types'

type SupplierFormProps = {
  supplier: Supplier | null
  pending: boolean
  error: string | null
  onSubmit: (input: SupplierInput) => void
}

export function SupplierForm({
  supplier,
  pending,
  error,
  onSubmit,
}: SupplierFormProps) {
  const [values, setValues] = useState({
    nombre: supplier?.nombre ?? '',
    rut: supplier?.rut ?? '',
    email: supplier?.email ?? '',
    telefono: supplier?.telefono ?? '',
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit({
      nombre: values.nombre.trim(),
      rut: values.rut.trim(),
      email: values.email.trim(),
      ...(values.telefono.trim() ? { telefono: values.telefono.trim() } : {}),
    })
  }

  return (
    <form className="management-form" onSubmit={submit}>
      {error && (
        <div className="management-error" role="alert">
          {error}
        </div>
      )}
      <label className="management-field">
        <span>Nombre</span>
        <input
          required
          minLength={2}
          maxLength={100}
          value={values.nombre}
          disabled={pending}
          onChange={(event) =>
            setValues((current) => ({ ...current, nombre: event.target.value }))
          }
        />
      </label>
      <label className="management-field">
        <span>RUT</span>
        <input
          required
          maxLength={20}
          value={values.rut}
          disabled={pending}
          onChange={(event) =>
            setValues((current) => ({ ...current, rut: event.target.value }))
          }
        />
      </label>
      <label className="management-field">
        <span>Correo electrónico</span>
        <input
          required
          type="email"
          maxLength={100}
          value={values.email}
          disabled={pending}
          onChange={(event) =>
            setValues((current) => ({ ...current, email: event.target.value }))
          }
        />
      </label>
      <label className="management-field">
        <span>Teléfono (opcional)</span>
        <input
          type="tel"
          maxLength={20}
          value={values.telefono}
          disabled={pending}
          onChange={(event) =>
            setValues((current) => ({ ...current, telefono: event.target.value }))
          }
        />
      </label>
      <div className="management-form-actions">
        <button className="primary-button" type="submit" disabled={pending}>
          {pending ? 'Guardando…' : supplier ? 'Guardar cambios' : 'Crear proveedor'}
        </button>
      </div>
    </form>
  )
}
