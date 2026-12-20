import { useId, useState, type FormEvent } from 'react'
import type { UserRole } from '@/features/auth/permissions'
import { apiErrorMessage } from '@/shared/api/errorMessage'
import { Modal } from '@/shared/ui'
import type { CreateUserInput, ManagedUser, UpdateUserInput } from './types'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const USER_ROLE_OPTIONS: readonly { value: UserRole; label: string }[] = [
  { value: 'ADMIN', label: 'Administrador (ADMIN)' },
  { value: 'SELLER', label: 'Vendedor (SELLER)' },
  { value: 'WAREHOUSE', label: 'Almacén (WAREHOUSE)' },
]

type UserFormModalProps = {
  open: boolean
  editing: ManagedUser | null
  isPending: boolean
  error: unknown
  onClose: () => void
  onCreate: (input: CreateUserInput) => void
  onUpdate: (id: number, input: UpdateUserInput) => void
}

export function UserFormModal({
  open,
  editing,
  isPending,
  error,
  onClose,
  onCreate,
  onUpdate,
}: UserFormModalProps) {
  const storeHintId = useId()
  const passwordHintId = useId()
  const [nombre, setNombre] = useState(editing?.nombre ?? '')
  const [email, setEmail] = useState(editing?.email ?? '')
  const [rol, setRol] = useState<UserRole>(editing?.rol?.nombre_rol ?? 'SELLER')
  const [tiendaId, setTiendaId] = useState(editing ? String(editing.tienda_id) : '')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedName = nombre.trim()
    const trimmedEmail = email.trim().toLowerCase()
    const trimmedStore = tiendaId.trim()

    if (!trimmedName) {
      setValidationError('El nombre es obligatorio.')
      return
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setValidationError('Ingresa un correo electrónico válido.')
      return
    }

    let parsedStoreId: number | undefined
    if (trimmedStore !== '') {
      const numeric = Number(trimmedStore)
      if (!Number.isInteger(numeric) || numeric <= 0) {
        setValidationError('El ID de tienda debe ser un número entero positivo.')
        return
      }
      parsedStoreId = numeric
    }

    if (!editing) {
      if (password.length < 6) {
        setValidationError('La contraseña debe tener al menos 6 caracteres.')
        return
      }
      if (password !== confirmPassword) {
        setValidationError('Las contraseñas no coinciden.')
        return
      }
      setValidationError(null)
      onCreate({
        nombre: trimmedName,
        email: trimmedEmail,
        password,
        rol,
        ...(parsedStoreId !== undefined ? { tienda_id: parsedStoreId } : {}),
      })
      return
    }

    setValidationError(null)
    onUpdate(editing.usuario_id, {
      nombre: trimmedName,
      email: trimmedEmail,
      rol,
      ...(parsedStoreId !== undefined ? { tienda_id: parsedStoreId } : {}),
    })
  }

  return (
    <Modal
      open={open}
      title={editing ? 'Editar usuario' : 'Nuevo usuario'}
      description={
        editing
          ? 'Actualiza los datos, el rol o la tienda asignada.'
          : 'Crea una cuenta con rol asignado para acceder al sistema.'
      }
      onClose={() => {
        if (!isPending) onClose()
      }}
      className="management-modal"
    >
      <form className="management-form" onSubmit={handleSubmit} noValidate>
        {validationError || error ? (
          <div className="management-error" role="alert">
            {validationError ?? apiErrorMessage(error)}
          </div>
        ) : null}
        <label className="management-field">
          <span>Nombre</span>
          <input
            required
            maxLength={100}
            value={nombre}
            disabled={isPending}
            onChange={(event) => setNombre(event.target.value)}
          />
        </label>
        <label className="management-field">
          <span>Correo electrónico</span>
          <input
            type="email"
            required
            maxLength={100}
            value={email}
            disabled={isPending}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="management-field">
          <span>Rol</span>
          <select
            value={rol}
            disabled={isPending}
            onChange={(event) => setRol(event.target.value as UserRole)}
          >
            {USER_ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <div className="management-field">
          <label className="management-field">
            <span>ID de tienda (opcional)</span>
            <input
              type="number"
              min={1}
              step={1}
              placeholder="Por defecto: Casa Matriz"
              aria-describedby={storeHintId}
              value={tiendaId}
              disabled={isPending}
              onChange={(event) => setTiendaId(event.target.value)}
            />
          </label>
          <small id={storeHintId} className="management-field-hint">
            Si lo dejas vacío, se asignará automáticamente a Casa Matriz.
          </small>
        </div>
        {!editing && (
          <>
            <div className="management-field">
              <label className="management-field">
                <span>Contraseña</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  aria-describedby={passwordHintId}
                  value={password}
                  disabled={isPending}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
              <small id={passwordHintId} className="management-field-hint">
                Mínimo 6 caracteres.
              </small>
            </div>
            <label className="management-field">
              <span>Confirmar contraseña</span>
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                disabled={isPending}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </label>
          </>
        )}
        <div className="management-form-actions">
          <button
            className="secondary-button"
            type="button"
            disabled={isPending}
            onClick={onClose}
          >
            Cancelar
          </button>
          <button className="primary-button" type="submit" disabled={isPending}>
            {isPending ? 'Guardando…' : editing ? 'Guardar cambios' : 'Crear usuario'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
