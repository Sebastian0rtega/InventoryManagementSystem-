import { useId, useState, type FormEvent } from 'react'
import { apiErrorMessage } from '@/shared/api/errorMessage'
import { Modal } from '@/shared/ui'
import type { ManagedUser } from './types'

type UserPasswordModalProps = {
  user: ManagedUser | null
  isPending: boolean
  error: unknown
  onClose: () => void
  onSubmit: (userId: number, password: string) => void
}

export function UserPasswordModal({
  user,
  isPending,
  error,
  onClose,
  onSubmit,
}: UserPasswordModalProps) {
  const passwordHintId = useId()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return

    if (password.length < 6) {
      setValidationError('La contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (password !== confirmPassword) {
      setValidationError('Las contraseñas no coinciden.')
      return
    }

    setValidationError(null)
    onSubmit(user.usuario_id, password)
  }

  return (
    <Modal
      open={user !== null}
      title="Cambiar contraseña"
      {...(user
        ? {
            description: `Asigna una nueva contraseña para ${user.nombre} (${user.email}).`,
          }
        : {})}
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
        <div className="management-field">
          <label className="management-field">
            <span>Nueva contraseña</span>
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
          <span>Confirmar nueva contraseña</span>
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
            {isPending ? 'Actualizando…' : 'Actualizar contraseña'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
