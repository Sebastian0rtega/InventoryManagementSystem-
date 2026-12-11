import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import {
  createUser,
  listUsers,
  updateManagedUser,
  updateUserStatus,
  type ManagedUserUpdateInput,
  type UserRecord,
  type UserInput,
} from '@/features/management/api'
import { useSession } from '@/features/auth/sessionContext'
import { queryKeys } from '@/shared/api/queryKeys'

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado.'
}

export function UsersPage() {
  const { user } = useSession()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<UserRecord | null>(null)
  const [statusError, setStatusError] = useState('')

  const usersQuery = useQuery({
    queryKey: [...queryKeys.management.users, page],
    queryFn: async ({ signal }) => (await listUsers(page, 10, { signal })).data,
  })

  const createMutation = useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id?: number
      input: ManagedUserUpdateInput
    }) => {
      if (id !== undefined) {
        return updateManagedUser(id, input)
      }
      if (!input.password) {
        throw new Error('La contraseña es obligatoria para crear un usuario.')
      }
      const newUser: UserInput = { ...input, password: input.password }
      return createUser(newUser)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.management.users })
      setShowForm(false)
      setEditing(null)
    },
  })
  const statusMutation = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) =>
      updateUserStatus(id, active),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.management.users })
      setStatusError('')
    },
    onError: (error) => setStatusError(errorText(error)),
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const storeValue = String(form.get('tienda_id') ?? '').trim()
    const input: ManagedUserUpdateInput = {
      nombre: String(form.get('nombre')).trim(),
      email: String(form.get('email')).trim(),
      ...(String(form.get('password') ?? '')
        ? { password: String(form.get('password')) }
        : {}),
      rol: String(form.get('rol')) as UserInput['rol'],
      ...(storeValue ? { tienda_id: Number(storeValue) } : {}),
    }
    createMutation.mutate({
      input,
      ...(editing ? { id: editing.usuario_id } : {}),
    })
  }

  return (
    <section className="management-page" aria-labelledby="users-title">
      <header className="management-heading">
        <div>
          <span className="management-overline">ADMINISTRACIÓN</span>
          <h1 id="users-title">Usuarios</h1>
          <p>Administra cuentas, roles y estado de acceso.</p>
        </div>
        <button
          className="management-button"
          type="button"
          onClick={() => {
            createMutation.reset()
            setEditing(null)
            setShowForm((value) => !value)
          }}
        >
          {showForm ? 'Cerrar formulario' : 'Nuevo usuario'}
        </button>
      </header>

      {statusError && (
        <div className="management-feedback" role="alert">
          {statusError}
        </div>
      )}
      {createMutation.error && (
        <div className="management-feedback" role="alert">
          No se pudo {editing ? 'actualizar' : 'crear'} el usuario.{' '}
          {errorText(createMutation.error)}
        </div>
      )}

      {showForm && (
        <form
          key={editing?.usuario_id ?? 'new'}
          className="management-card"
          onSubmit={submit}
        >
          <h2>{editing ? 'Editar usuario' : 'Crear usuario'}</h2>
          <div className="management-form-grid">
            <label className="management-field">
              Nombre
              <input
                name="nombre"
                required
                minLength={1}
                maxLength={100}
                defaultValue={editing?.nombre ?? ''}
              />
            </label>
            <label className="management-field">
              Correo electrónico
              <input
                name="email"
                type="email"
                required
                maxLength={100}
                defaultValue={editing?.email ?? ''}
              />
            </label>
            <label className="management-field">
              {editing ? 'Nueva contraseña (opcional)' : 'Contraseña temporal'}
              <input
                name="password"
                type="password"
                required={!editing}
                minLength={6}
                autoComplete="new-password"
              />
            </label>
            <label className="management-field">
              Rol
              <select
                name="rol"
                required
                defaultValue={editing?.rol?.nombre_rol ?? 'SELLER'}
              >
                <option value="SELLER">Vendedor</option>
                <option value="WAREHOUSE">Bodeguero</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </label>
            <label className="management-field">
              ID de tienda (opcional)
              <input
                name="tienda_id"
                type="number"
                min="1"
                step="1"
                defaultValue={editing?.tienda_id ?? ''}
              />
            </label>
          </div>
          <p className="management-muted">
            {!editing && 'Si no indicas tienda, la API asigna Casa Matriz.'}
          </p>
          <button
            className="management-button"
            type="submit"
            disabled={createMutation.isPending}
          >
            {createMutation.isPending
              ? 'Guardando…'
              : editing
                ? 'Guardar cambios'
                : 'Crear usuario'}
          </button>
        </form>
      )}

      {usersQuery.isError && (
        <div className="management-feedback" role="alert">
          No se pudieron cargar los usuarios. {errorText(usersQuery.error)}
          <button
            className="management-button management-button-secondary"
            type="button"
            onClick={() => void usersQuery.refetch()}
          >
            Reintentar
          </button>
        </div>
      )}
      {usersQuery.isPending && <p role="status">Cargando usuarios…</p>}
      {usersQuery.data && (
        <>
          {usersQuery.data.items.length === 0 ? (
            <div className="management-card management-empty">
              No hay usuarios registrados.
            </div>
          ) : (
            <div className="management-table-wrap">
              <table className="management-table">
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>Rol</th>
                    <th>Tienda</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {usersQuery.data.items.map((record) => (
                    <tr key={record.usuario_id}>
                      <td>
                        <strong>{record.nombre}</strong>
                        <div className="management-muted">{record.email}</div>
                      </td>
                      <td>{record.rol?.nombre_rol ?? `Rol #${record.rol_id}`}</td>
                      <td>{record.tienda?.nombre ?? `Tienda #${record.tienda_id}`}</td>
                      <td>
                        <span
                          className={`management-status${record.activo ? '' : ' management-status-inactive'}`}
                        >
                          {record.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td>
                        {record.usuario_id === user?.usuario_id ? (
                          <span className="management-muted">Sesión actual</span>
                        ) : (
                          <>
                            <button
                              className="management-button management-button-secondary"
                              type="button"
                              onClick={() => {
                                createMutation.reset()
                                setEditing(record)
                                setShowForm(true)
                              }}
                            >
                              Editar
                            </button>
                            <button
                              className="management-button management-button-secondary"
                              type="button"
                              disabled={statusMutation.isPending}
                              onClick={() =>
                                statusMutation.mutate({
                                  id: record.usuario_id,
                                  active: !record.activo,
                                })
                              }
                            >
                              {record.activo ? 'Desactivar' : 'Activar'}
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <nav className="management-pagination" aria-label="Paginación de usuarios">
            <span>
              Página {usersQuery.data.page}; {usersQuery.data.total} usuarios
            </span>
            <div className="management-actions">
              <button
                className="management-button management-button-secondary"
                type="button"
                disabled={page <= 1 || usersQuery.isFetching}
                onClick={() => setPage((value) => value - 1)}
              >
                Anterior
              </button>
              <button
                className="management-button management-button-secondary"
                type="button"
                disabled={
                  page * usersQuery.data.pageSize >= usersQuery.data.total ||
                  usersQuery.isFetching
                }
                onClick={() => setPage((value) => value + 1)}
              >
                Siguiente
              </button>
            </div>
          </nav>
        </>
      )}
    </section>
  )
}
