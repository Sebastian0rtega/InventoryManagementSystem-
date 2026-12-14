import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  deactivateCustomer,
  createCustomer,
  listCustomers,
  updateCustomer,
} from '@/features/customers/api'
import { CustomerForm } from '@/features/customers/CustomerForm'
import type { Customer, CustomerInput } from '@/features/customers/types'
import { useSession } from '@/features/auth/sessionContext'
import { apiErrorMessage } from '@/shared/api/errorMessage'
import { queryKeys } from '@/shared/api/queryKeys'
import { Modal, Pagination, Table, type TableColumn, useToast } from '@/shared/ui'
import './ManagementPages.css'

const pageLimit = 20

export function CustomersPage() {
  const { user } = useSession()
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchDraft, setSearchDraft] = useState(searchParams.get('q') ?? '')
  const [status, setStatus] = useState(searchParams.get('active') ?? 'true')
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [customerToDeactivate, setCustomerToDeactivate] = useState<Customer | null>(
    null,
  )
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const searchTerm = searchParams.get('q')
  const canDeactivate = user?.rol.nombre_rol === 'ADMIN'
  const listParams = useMemo(
    () => ({
      ...(searchTerm ? { q: searchTerm } : {}),
      ...(status === 'all' ? {} : { activo: status === 'true' }),
      page,
      limit: pageLimit,
    }),
    [page, searchTerm, status],
  )

  const customersQuery = useQuery({
    queryKey: queryKeys.customers.list(listParams),
    queryFn: async ({ signal }) => (await listCustomers(listParams, signal)).data,
  })
  const createMutation = useMutation({
    mutationFn: (input: CustomerInput) => createCustomer(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.customers.lists() })
      setFormOpen(false)
      showToast('Cliente creado correctamente.', 'success')
    },
  })
  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: number; input: CustomerInput }) =>
      updateCustomer(id, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.customers.lists() })
      setFormOpen(false)
      setEditingCustomer(null)
      showToast('Cliente actualizado correctamente.', 'success')
    },
  })
  const deactivateMutation = useMutation({
    mutationFn: (id: number) => deactivateCustomer(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.customers.lists() })
      setCustomerToDeactivate(null)
      showToast('Cliente desactivado correctamente.', 'success')
    },
  })

  const columns: TableColumn<Customer>[] = [
    { key: 'name', header: 'Cliente', render: (customer) => customer.nombre },
    { key: 'rut', header: 'RUT', render: (customer) => customer.rut },
    { key: 'email', header: 'Correo', render: (customer) => customer.email },
    {
      key: 'phone',
      header: 'Teléfono',
      render: (customer) => customer.telefono || '—',
    },
    {
      key: 'status',
      header: 'Estado',
      render: (customer) => (
        <span
          className={`management-status ${customer.activo ? 'management-status-active' : 'management-status-inactive'}`}
        >
          {customer.activo ? 'Activo' : 'Inactivo'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Acciones',
      render: (customer) => (
        <div className="management-row-actions">
          <button
            className="management-link-button"
            type="button"
            onClick={() => {
              setEditingCustomer(customer)
              setFormOpen(true)
              createMutation.reset()
              updateMutation.reset()
            }}
          >
            Editar
          </button>
          {canDeactivate && customer.activo && (
            <button
              className="management-link-button management-danger-button"
              type="button"
              onClick={() => setCustomerToDeactivate(customer)}
            >
              Desactivar
            </button>
          )}
        </div>
      ),
    },
  ]

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = new URLSearchParams(searchParams)
    if (searchDraft.trim()) {
      next.set('q', searchDraft.trim())
    } else {
      next.delete('q')
    }
    next.delete('page')
    setSearchParams(next)
  }

  function openCreateForm() {
    setEditingCustomer(null)
    createMutation.reset()
    updateMutation.reset()
    setFormOpen(true)
  }

  function submitCustomer(input: CustomerInput) {
    if (editingCustomer) {
      updateMutation.mutate({ id: editingCustomer.cliente_id, input })
    } else {
      createMutation.mutate(input)
    }
  }

  return (
    <section className="management-page" aria-labelledby="customers-title">
      <header className="management-heading">
        <div>
          <span className="inventory-overline">VENTAS</span>
          <h1 id="customers-title">Clientes</h1>
          <p>Administra la información de clientes para registrar ventas.</p>
        </div>
        <button className="primary-button" type="button" onClick={openCreateForm}>
          Nuevo cliente
        </button>
      </header>

      <form className="management-filters" onSubmit={submitSearch}>
        <label className="management-field management-search-field">
          <span>Buscar por nombre, RUT o correo</span>
          <input
            type="search"
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
          />
        </label>
        <label className="management-field">
          <span>Estado</span>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setSearchParams((current) => {
                const next = new URLSearchParams(current)
                next.delete('page')
                next.set('active', event.target.value)
                return next
              })
            }}
          >
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
            <option value="all">Todos</option>
          </select>
        </label>
        <button className="secondary-button" type="submit">
          Buscar
        </button>
      </form>

      {customersQuery.isPending && <p role="status">Cargando clientes…</p>}
      {customersQuery.isError && (
        <div className="management-error" role="alert">
          <p>
            No se pudieron cargar los clientes: {apiErrorMessage(customersQuery.error)}
          </p>
          <button type="button" onClick={() => void customersQuery.refetch()}>
            Reintentar
          </button>
        </div>
      )}
      {customersQuery.data && (
        <>
          <p className="management-result-count">
            {customersQuery.data.total} cliente(s)
          </p>
          <Table
            columns={columns}
            rows={customersQuery.data.data}
            getRowKey={(customer) => customer.cliente_id}
            caption="Clientes registrados"
            emptyMessage="No hay clientes que coincidan con los filtros."
          />
          <Pagination
            page={customersQuery.data.page}
            totalPages={customersQuery.data.totalPages}
            label="Paginación de clientes"
            onPageChange={(nextPage) =>
              setSearchParams((current) => {
                const next = new URLSearchParams(current)
                next.set('page', String(nextPage))
                return next
              })
            }
          />
        </>
      )}

      <Modal
        open={formOpen}
        title={editingCustomer ? 'Editar cliente' : 'Nuevo cliente'}
        description="Completa los datos del cliente. El RUT y correo deben ser únicos."
        onClose={() => {
          if (!createMutation.isPending && !updateMutation.isPending) {
            setFormOpen(false)
            setEditingCustomer(null)
          }
        }}
        className="management-modal"
      >
        <CustomerForm
          key={editingCustomer?.cliente_id ?? 'new'}
          customer={editingCustomer}
          pending={createMutation.isPending || updateMutation.isPending}
          error={
            createMutation.error
              ? apiErrorMessage(createMutation.error)
              : updateMutation.error
                ? apiErrorMessage(updateMutation.error)
                : null
          }
          onSubmit={submitCustomer}
        />
      </Modal>

      <Modal
        open={customerToDeactivate !== null}
        title="Desactivar cliente"
        description={`¿Desactivar a ${customerToDeactivate?.nombre}? Las ventas históricas se conservarán.`}
        onClose={() => {
          if (!deactivateMutation.isPending) {
            setCustomerToDeactivate(null)
            deactivateMutation.reset()
          }
        }}
        className="management-modal"
      >
        {deactivateMutation.error && (
          <div className="management-error" role="alert">
            {apiErrorMessage(deactivateMutation.error)}
          </div>
        )}
        <div className="management-form-actions">
          <button
            className="secondary-button"
            type="button"
            disabled={deactivateMutation.isPending}
            onClick={() => setCustomerToDeactivate(null)}
          >
            Cancelar
          </button>
          <button
            className="danger-button"
            type="button"
            disabled={deactivateMutation.isPending || !customerToDeactivate}
            onClick={() => {
              if (customerToDeactivate) {
                deactivateMutation.mutate(customerToDeactivate.cliente_id)
              }
            }}
          >
            {deactivateMutation.isPending ? 'Desactivando…' : 'Confirmar'}
          </button>
        </div>
      </Modal>
    </section>
  )
}
