import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useSession } from '@/features/auth/sessionContext'
import { updateUser } from '@/features/users/api'
import { apiErrorMessage } from '@/shared/api/errorMessage'
import { queryKeys } from '@/shared/api/queryKeys'
import { useToast } from '@/shared/ui/toastContext'
import './AccountPage.css'

export function ProfilePage() {
  const { user } = useSession()
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const [name, setName] = useState(user?.nombre ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')

  const refreshSession = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.auth.currentUser })
  }
  const profileMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('No se encontró la sesión activa.')
      return updateUser(user.usuario_id, { nombre: name.trim(), email: email.trim() })
    },
    onSuccess: async () => {
      await refreshSession()
      showToast('Perfil actualizado correctamente.', 'success')
    },
  })
  const passwordMutation = useMutation({
    mutationFn: async (password: string) => {
      if (!user) throw new Error('No se encontró la sesión activa.')
      return updateUser(user.usuario_id, { password })
    },
    onSuccess: () => {
      setNewPassword('')
      setConfirmPassword('')
      setPasswordError('')
      showToast('Contraseña cambiada correctamente.', 'success')
    },
  })

  const submitProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    profileMutation.mutate()
  }
  const submitPassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPasswordError('')
    if (newPassword.length < 6) {
      setPasswordError('La contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Las contraseñas no coinciden.')
      return
    }
    passwordMutation.mutate(newPassword)
  }

  if (!user)
    return (
      <section className="account-page">
        <h1>Mi perfil</h1>
        <p>No se encontró la sesión activa.</p>
      </section>
    )

  return (
    <section className="account-page" aria-labelledby="profile-title">
      <header className="account-heading">
        <div>
          <span className="inventory-overline">CUENTA</span>
          <h1 id="profile-title">Mi perfil</h1>
          <p>Administra tus datos y las credenciales de acceso.</p>
        </div>
      </header>
      <div className="account-layout">
        <form className="account-card" onSubmit={submitProfile}>
          <h2>Datos personales</h2>
          <label htmlFor="profile-name">Nombre</label>
          <input
            id="profile-name"
            autoComplete="name"
            required
            minLength={1}
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <label htmlFor="profile-email">Correo electrónico</label>
          <input
            id="profile-email"
            type="email"
            autoComplete="email"
            required
            maxLength={100}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <div className="account-readonly">
            <span>Rol</span>
            <strong>{user.rol.nombre_rol}</strong>
            {user.tienda && (
              <>
                <span>Tienda</span>
                <strong>{user.tienda.nombre}</strong>
              </>
            )}
          </div>
          {profileMutation.isError && (
            <p className="account-error" role="alert">
              No se pudo guardar el perfil: {apiErrorMessage(profileMutation.error)}
            </p>
          )}
          <button
            className="primary-button"
            type="submit"
            disabled={profileMutation.isPending}
          >
            {profileMutation.isPending ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </form>
        <form className="account-card" onSubmit={submitPassword}>
          <h2>Cambiar contraseña</h2>
          <p className="account-hint">
            Usa al menos 6 caracteres. La nueva contraseña reemplazará la actual.
          </p>
          <label htmlFor="new-password">Nueva contraseña</label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
          />
          <label htmlFor="confirm-password">Confirmar contraseña</label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
          {(passwordError || passwordMutation.isError) && (
            <p className="account-error" role="alert">
              {passwordError ||
                `No se pudo cambiar la contraseña: ${apiErrorMessage(passwordMutation.error)}`}
            </p>
          )}
          <button
            className="primary-button"
            type="submit"
            disabled={passwordMutation.isPending}
          >
            {passwordMutation.isPending ? 'Actualizando…' : 'Cambiar contraseña'}
          </button>
        </form>
      </div>
    </section>
  )
}
