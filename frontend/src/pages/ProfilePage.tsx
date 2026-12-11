import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useSession } from '@/features/auth/sessionContext'
import { updateOwnProfile } from '@/features/management/api'
import { queryKeys } from '@/shared/api/queryKeys'

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado.'
}

export function ProfilePage() {
  const { user } = useSession()
  const queryClient = useQueryClient()
  const [saved, setSaved] = useState(false)
  const mutation = useMutation({
    mutationFn: (input: { email: string; nombre: string; password?: string }) => {
      if (!user) {
        throw new Error('No hay una sesión activa para actualizar el perfil.')
      }
      return updateOwnProfile(user.usuario_id, input)
    },
    onSuccess: async () => {
      setSaved(true)
      await queryClient.invalidateQueries({ queryKey: queryKeys.auth.currentUser })
    },
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') ?? '')
    mutation.mutate({
      nombre: String(form.get('nombre')).trim(),
      email: String(form.get('email')).trim(),
      ...(password ? { password } : {}),
    })
  }

  return (
    <section className="management-page" aria-labelledby="profile-title">
      <header className="management-heading">
        <div>
          <span className="management-overline">CUENTA</span>
          <h1 id="profile-title">Mi perfil</h1>
          <p>Actualiza tus datos personales y contraseña.</p>
        </div>
      </header>

      {saved && (
        <div className="management-feedback" role="status">
          Tus datos se actualizaron correctamente.
        </div>
      )}
      {mutation.error && (
        <div className="management-feedback" role="alert">
          No se pudo actualizar el perfil. {errorText(mutation.error)}
        </div>
      )}

      <form className="management-card" onSubmit={submit}>
        <div className="management-form-grid">
          <label className="management-field">
            Nombre
            <input
              name="nombre"
              required
              maxLength={100}
              defaultValue={user?.nombre ?? ''}
            />
          </label>
          <label className="management-field">
            Correo electrónico
            <input
              name="email"
              type="email"
              required
              maxLength={100}
              defaultValue={user?.email ?? ''}
            />
          </label>
          <label className="management-field">
            Nueva contraseña (opcional)
            <input
              name="password"
              type="password"
              minLength={6}
              autoComplete="new-password"
            />
          </label>
          <div className="management-field">
            Rol
            <span>{user?.rol.nombre_rol}</span>
          </div>
        </div>
        <div className="management-actions management-actions-spaced">
          <button
            className="management-button"
            type="submit"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </section>
  )
}
