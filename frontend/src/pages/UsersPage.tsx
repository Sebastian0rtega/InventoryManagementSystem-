import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { UserRole } from '@/features/auth/permissions'
import { useSession } from '@/features/auth/sessionContext'
import {
  createUser,
  listUsers,
  updateUser,
  updateUserStatus,
} from '@/features/users/api'
import type {
  CreateUserInput,
  ManagedUser,
  UpdateUserInput,
} from '@/features/users/types'
import { UserFormModal } from '@/features/users/UserFormModal'
import { UserPasswordModal } from '@/features/users/UserPasswordModal'
import { apiErrorMessage } from '@/shared/api/errorMessage'
import { queryKeys } from '@/shared/api/queryKeys'
import { Modal, Pagination, Table, type TableColumn, useToast } from '@/shared/ui'
import './ManagementPages.css'

const pageSize = 10

const USER_ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrador',
  SELLER: 'Vendedor',
  WAREHOUSE: 'Almacén',
}

export function UsersPage() {
  const { user: currentUser } = useSession()
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ManagedUser | null>(null)
  const [passwordUser, setPasswordUser] = useState<ManagedUser | null>(null)
  const [statusUser, setStatusUser] = useState<ManagedUser | null>(null)

  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const listParams = { page, pageSize }

  const usersQuery = useQuery({
    queryKey: queryKeys.users.list(listParams),
    queryFn: async ({ signal }) => (await listUsers(listParams, signal)).data,
  })

  const createMutation = useMutation({
    mutationFn: (input: CreateUserInput) => createUser(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
      setFormOpen(false)
      setEditing(null)
      showToast('Usuario creado correctamente.', 'success')
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateUserInput }) =>
      updateUser(id, input),
    onSuccess: async (_response, variables) => {
      const invalidations: Promise<unknown>[] = [
        queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
      ]
      if (currentUser?.usuario_id === variables.id) {
        invalidations.push(
          queryClient.invalidateQueries({ queryKey: queryKeys.auth.currentUser }),
        )
      }
      await Promise.all(invalidations)
      setFormOpen(false)
      setEditing(null)
      showToast('Usuario actualizado correctamente.', 'success')
    },
  })

  const passwordMutation = useMutation({
    mutationFn: ({ id, password }: { id: number; password: string }) =>
      updateUser(id, { password }),
    onSuccess: () => {
      setPasswordUser(null)
      showToast('Contraseña actualizada correctamente.', 'success')
    },
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) =>
      updateUserStatus(id, activo),
    onSuccess: async (_response, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
      setStatusUser(null)
      showToast(
        variables.activo
          ? 'Usuario activado correctamente.'
          : 'Usuario desactivado correctamente.',
        'success',
      )
    },
  })

  function openCreate() {
    createMutation.reset()
    updateMutation.reset()
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(target: ManagedUser) {
    createMutation.reset()
    updateMutation.reset()
    setEditing(target)
    setFormOpen(true)
  }

  function closeForm() {
    if (createMutation.isPending || updateMutation.isPending) return
    setFormOpen(false)
    setEditing(null)
    createMutation.reset()
    updateMutation.reset()
  }

  function handlePageChange(nextPage: number) {
    const nextParams = new URLSearchParams(searchParams)
    if (nextPage <= 1) {
      nextParams.delete('page')
    } else {
      nextParams.set('page', String(nextPage))
    }
    setSearchParams(nextParams)
  }

  const columns: TableColumn<ManagedUser>[] = [
    {
      key: 'name',
      header: 'Usuario',
      render: (target) => (
        <span>
          {target.nombre}
          {currentUser?.usuario_id === target.usuario_id && (
            <span className="management-user-self"> (Tú)</span>
          )}
        </span>
      ),
    },
    {
      key: 'email',
      header: 'Correo',
      render: (target) => target.email,
    },
    {
      key: 'role',
      header: 'Rol',
      render: (target) =>
        target.rol ? USER_ROLE_LABELS[target.rol.nombre_rol] : `Rol #${target.rol_id}`,
    },
    {
      key: 'store',
      header: 'Tienda',
      render: (target) => target.tienda?.nombre ?? `Tienda #${target.tienda_id}`,
    },
    {
      key: 'status',
      header: 'Estado',
      render: (target) => (
        <span
          className={`management-status ${target.activo ? 'management-status-active' : 'management-status-inactive'}`}
        >
          {target.activo ? 'Activo' : 'Inactivo'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Acciones',
      render: (target) => {
        const isCurrentUser = currentUser?.usuario_id === target.usuario_id
        return (
          <div className="management-row-actions">
            <button
              className="management-link-button"
              type="button"
              onClick={() => openEdit(target)}
            >
              Editar
            </button>
            <button
              className="management-link-button"
              type="button"
              onClick={() => {
                passwordMutation.reset()
                setPasswordUser(target)
              }}
            >
              Contraseña
            </button>
            <button
              className={`management-link-button${target.activo ? ' management-danger-button' : ''}`}
              type="button"
              disabled={isCurrentUser && target.activo}
              title={
                isCurrentUser && target.activo
                  ? 'No puedes desactivar tu propia cuenta.'
                  : undefined
              }
              onClick={() => {
                statusMutation.reset()
                setStatusUser(target)
              }}
            >
              {target.activo ? 'Desactivar' : 'Activar'}
            </button>
          </div>
        )
      },
    },
  ]

  const data = usersQuery.data
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
  const rangeStart = data && data.total > 0 ? (data.page - 1) * data.pageSize + 1 : 0
  const rangeEnd = data ? Math.min(data.page * data.pageSize, data.total) : 0

  return (
    <section className="management-page" aria-labelledby="users-title">
      <header className="management-heading">
        <div>
          <span className="inventory-overline">ADMINISTRACIÓN</span>
          <h1 id="users-title">Usuarios</h1>
          <p>Administra cuentas, roles, estados y contraseñas de acceso.</p>
        </div>
        <button className="primary-button" type="button" onClick={openCreate}>
          Nuevo usuario
        </button>
      </header>

      {usersQuery.isPending && <p role="status">Cargando usuarios…</p>}
      {usersQuery.isError && (
        <div className="management-error" role="alert">
          <p>No se pudieron cargar los usuarios: {apiErrorMessage(usersQuery.error)}</p>
          <button type="button" onClick={() => void usersQuery.refetch()}>
            Reintentar
          </button>
        </div>
      )}
      {data && (
        <>
          <p className="management-result-count">
            {data.total === 0
              ? '0 usuarios registrados.'
              : `Mostrando ${rangeStart}–${rangeEnd} de ${data.total} usuarios.`}
          </p>
          <Table
            columns={columns}
            rows={data.items}
            getRowKey={(target) => target.usuario_id}
            caption="Usuarios registrados"
            emptyMessage="Aún no hay usuarios registrados."
          />
          <Pagination
            page={data.page}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            label="Paginación de usuarios"
          />
        </>
      )}

      {formOpen && (
        <UserFormModal
          key={editing ? `edit-${editing.usuario_id}` : 'create'}
          open={formOpen}
          editing={editing}
          isPending={createMutation.isPending || updateMutation.isPending}
          error={editing ? updateMutation.error : createMutation.error}
          onClose={closeForm}
          onCreate={(input) => createMutation.mutate(input)}
          onUpdate={(id, input) => updateMutation.mutate({ id, input })}
        />
      )}

      {passwordUser && (
        <UserPasswordModal
          key={passwordUser.usuario_id}
          user={passwordUser}
          isPending={passwordMutation.isPending}
          error={passwordMutation.error}
          onClose={() => {
            if (!passwordMutation.isPending) {
              setPasswordUser(null)
              passwordMutation.reset()
            }
          }}
          onSubmit={(id, password) => passwordMutation.mutate({ id, password })}
        />
      )}

      <Modal
        open={statusUser !== null}
        title={statusUser?.activo ? 'Desactivar usuario' : 'Activar usuario'}
        {...(statusUser
          ? {
              description: statusUser.activo
                ? `¿Desactivar a ${statusUser.nombre} (${statusUser.email})? No podrá iniciar sesión hasta volver a activarse.`
                : `¿Activar a ${statusUser.nombre} (${statusUser.email})? Recuperará acceso según su rol.`,
            }
          : {})}
        onClose={() => {
          if (!statusMutation.isPending) {
            setStatusUser(null)
            statusMutation.reset()
          }
        }}
        className="management-modal"
      >
        {statusMutation.error && (
          <div className="management-error" role="alert">
            {apiErrorMessage(statusMutation.error)}
          </div>
        )}
        <div className="management-form-actions">
          <button
            className="secondary-button"
            type="button"
            disabled={statusMutation.isPending}
            onClick={() => {
              setStatusUser(null)
              statusMutation.reset()
            }}
          >
            Cancelar
          </button>
          <button
            className={statusUser?.activo ? 'danger-button' : 'primary-button'}
            type="button"
            disabled={statusMutation.isPending || !statusUser}
            onClick={() => {
              if (statusUser) {
                statusMutation.mutate({
                  id: statusUser.usuario_id,
                  activo: !statusUser.activo,
                })
              }
            }}
          >
            {statusMutation.isPending
              ? 'Actualizando…'
              : statusUser?.activo
                ? 'Desactivar'
                : 'Activar'}
          </button>
        </div>
      </Modal>
    </section>
  )
}
