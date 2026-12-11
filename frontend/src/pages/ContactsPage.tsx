import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useSession } from '@/features/auth/sessionContext'
import {
  customersApi,
  suppliersApi,
  type Contact,
  type ContactInput,
} from '@/features/management/api'
import { queryKeys } from '@/shared/api/queryKeys'

type ContactKind = 'customers' | 'suppliers'

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado.'
}

export function ContactsPage({ kind }: { kind: ContactKind }) {
  const { user } = useSession()
  const role = user?.rol.nombre_rol
  const isAdmin = role === 'ADMIN'
  const isCustomerPage = kind === 'customers'
  const canWrite = isAdmin || isCustomerPage
  const api = isCustomerPage ? customersApi : suppliersApi
  const key = isCustomerPage
    ? queryKeys.management.customers
    : queryKeys.management.suppliers
  const title = isCustomerPage ? 'Clientes' : 'Proveedores'
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('true')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<Contact | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [confirmId, setConfirmId] = useState<number | null>(null)

  const contactsQuery = useQuery({
    queryKey: [...key, { search, activeFilter, page }],
    queryFn: async ({ signal }) =>
      (
        await api.list(
          {
            ...(search.trim() ? { q: search.trim() } : {}),
            ...(activeFilter !== 'all' ? { activo: activeFilter === 'true' } : {}),
            page,
            limit: 20,
          },
          { signal },
        )
      ).data,
  })

  const saveMutation = useMutation({
    mutationFn: async ({ input, id }: { input: ContactInput; id?: number }) =>
      api.save(input, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: key })
      setShowForm(false)
      setEditing(null)
    },
  })
  const deactivateMutation = useMutation({
    mutationFn: api.deactivate,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: key })
      setConfirmId(null)
    },
  })

  function submitContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const telefono = String(form.get('telefono') ?? '').trim()
    const input: ContactInput = {
      nombre: String(form.get('nombre')).trim(),
      rut: String(form.get('rut')).trim(),
      email: String(form.get('email')).trim(),
      ...(telefono ? { telefono } : {}),
    }
    saveMutation.mutate({
      input,
      ...(editing ? { id: editing.cliente_id ?? editing.proveedor_id } : {}),
    })
  }

  const error = saveMutation.error ?? deactivateMutation.error

  return (
    <section className="management-page" aria-labelledby="contacts-title">
      <header className="management-heading">
        <div>
          <span className="management-overline">RELACIONES COMERCIALES</span>
          <h1 id="contacts-title">{title}</h1>
          <p>
            {isCustomerPage
              ? 'Gestiona los clientes para asociarlos a las ventas.'
              : 'Consulta los proveedores disponibles para registrar compras.'}
          </p>
        </div>
        {canWrite && (
          <button
            className="management-button"
            type="button"
            onClick={() => {
              setEditing(null)
              setShowForm(true)
            }}
          >
            Nuevo {isCustomerPage ? 'cliente' : 'proveedor'}
          </button>
        )}
      </header>

      {error && (
        <div className="management-feedback" role="alert">
          {errorText(error)}
        </div>
      )}

      {showForm && canWrite && (
        <form
          key={editing?.cliente_id ?? editing?.proveedor_id ?? 'new'}
          className="management-card"
          onSubmit={submitContact}
        >
          <h2>
            {editing
              ? `Editar ${isCustomerPage ? 'cliente' : 'proveedor'}`
              : `Nuevo ${isCustomerPage ? 'cliente' : 'proveedor'}`}
          </h2>
          <div className="management-form-grid">
            <label className="management-field">
              Nombre
              <input
                name="nombre"
                required
                minLength={2}
                maxLength={100}
                defaultValue={editing?.nombre ?? ''}
              />
            </label>
            <label className="management-field">
              RUT
              <input
                name="rut"
                required
                maxLength={20}
                placeholder="76123456-7"
                defaultValue={editing?.rut ?? ''}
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
              Teléfono
              <input
                name="telefono"
                type="tel"
                maxLength={20}
                placeholder="+56912345678"
                defaultValue={editing?.telefono ?? ''}
              />
            </label>
          </div>
          <div className="management-actions management-actions-spaced">
            <button
              className="management-button"
              type="submit"
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? 'Guardando…' : 'Guardar'}
            </button>
            <button
              className="management-button management-button-secondary"
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => {
                setShowForm(false)
                setEditing(null)
              }}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="management-toolbar">
        <label className="management-field">
          Buscar
          <input
            type="search"
            value={search}
            placeholder="Nombre, RUT o correo"
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </label>
        <label className="management-field">
          Estado
          <select
            value={activeFilter}
            onChange={(event) => {
              setActiveFilter(event.target.value)
              setPage(1)
            }}
          >
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
            <option value="all">Todos</option>
          </select>
        </label>
        <span className="management-muted">
          {contactsQuery.data ? `${contactsQuery.data.total} registros` : title}
        </span>
      </div>

      {contactsQuery.isError && (
        <div className="management-feedback" role="alert">
          No se pudieron cargar los registros. {errorText(contactsQuery.error)}
          <button
            className="management-button management-button-secondary"
            type="button"
            onClick={() => void contactsQuery.refetch()}
          >
            Reintentar
          </button>
        </div>
      )}
      {contactsQuery.isPending && <p role="status">Cargando {title.toLowerCase()}…</p>}
      {contactsQuery.data && (
        <>
          {contactsQuery.data.data.length === 0 ? (
            <div className="management-card management-empty">
              No hay registros para estos filtros.
            </div>
          ) : (
            <div className="management-table-wrap">
              <table className="management-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>RUT</th>
                    <th>Correo</th>
                    <th>Teléfono</th>
                    <th>Estado</th>
                    {canWrite && <th>Acciones</th>}
                  </tr>
                </thead>
                <tbody>
                  {contactsQuery.data.data.map((contact) => {
                    const id = contact.cliente_id ?? contact.proveedor_id ?? 0
                    return (
                      <tr key={id}>
                        <td>{contact.nombre}</td>
                        <td>{contact.rut}</td>
                        <td>{contact.email}</td>
                        <td>{contact.telefono || '—'}</td>
                        <td>
                          <span
                            className={`management-status${contact.activo ? '' : ' management-status-inactive'}`}
                          >
                            {contact.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        {canWrite && (
                          <td>
                            <div className="management-actions">
                              <button
                                className="management-button management-button-secondary"
                                type="button"
                                onClick={() => {
                                  setEditing(contact)
                                  setShowForm(true)
                                }}
                              >
                                Editar
                              </button>
                              {isAdmin &&
                                contact.activo &&
                                (confirmId === id ? (
                                  <>
                                    <button
                                      className="management-button management-button-danger"
                                      type="button"
                                      disabled={deactivateMutation.isPending}
                                      onClick={() => deactivateMutation.mutate(id)}
                                    >
                                      Confirmar baja
                                    </button>
                                    <button
                                      className="management-button management-button-secondary"
                                      type="button"
                                      onClick={() => setConfirmId(null)}
                                    >
                                      Cancelar
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    className="management-button management-button-secondary"
                                    type="button"
                                    onClick={() => setConfirmId(id)}
                                  >
                                    Desactivar
                                  </button>
                                ))}
                            </div>
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          <nav
            className="management-pagination"
            aria-label={`Paginación de ${title.toLowerCase()}`}
          >
            <span>
              Página {contactsQuery.data.page}; {contactsQuery.data.total} resultados
            </span>
            <div className="management-actions">
              <button
                className="management-button management-button-secondary"
                type="button"
                disabled={page <= 1 || contactsQuery.isFetching}
                onClick={() => setPage((value) => value - 1)}
              >
                Anterior
              </button>
              <button
                className="management-button management-button-secondary"
                type="button"
                disabled={
                  page >= contactsQuery.data.totalPages || contactsQuery.isFetching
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
