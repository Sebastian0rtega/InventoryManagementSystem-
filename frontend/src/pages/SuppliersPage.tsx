import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useSession } from '@/features/auth/sessionContext'
import {
  createSupplier,
  deactivateSupplier,
  listSuppliers,
  updateSupplier,
} from '@/features/suppliers/api'
import { SupplierForm } from '@/features/suppliers/SupplierForm'
import type { Supplier, SupplierInput } from '@/features/suppliers/types'
import { apiErrorMessage } from '@/shared/api/errorMessage'
import { queryKeys } from '@/shared/api/queryKeys'
import { Modal, Pagination, Table, type TableColumn, useToast } from '@/shared/ui'
import './ManagementPages.css'

const pageLimit = 20

export function SuppliersPage() {
  const { user } = useSession()
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchDraft, setSearchDraft] = useState(searchParams.get('q') ?? '')
  const [status, setStatus] = useState(searchParams.get('active') ?? 'true')
  const [formOpen, setFormOpen] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null)
  const [supplierToDeactivate, setSupplierToDeactivate] = useState<Supplier | null>(
    null,
  )
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const searchTerm = searchParams.get('q')
  const canManage = user?.rol.nombre_rol === 'ADMIN'
  const listParams = useMemo(
    () => ({
      ...(searchTerm ? { q: searchTerm } : {}),
      ...(status === 'all' ? {} : { activo: status === 'true' }),
      page,
      limit: pageLimit,
    }),
    [page, searchTerm, status],
  )

  const suppliersQuery = useQuery({
    queryKey: queryKeys.suppliers.list(listParams),
    queryFn: async ({ signal }) => (await listSuppliers(listParams, signal)).data,
  })
  const createMutation = useMutation({
    mutationFn: (input: SupplierInput) => createSupplier(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.suppliers.lists() })
      setFormOpen(false)
      showToast('Proveedor creado correctamente.', 'success')
    },
  })
  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: number; input: SupplierInput }) =>
      updateSupplier(id, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.suppliers.lists() })
      setFormOpen(false)
      setEditingSupplier(null)
      showToast('Proveedor actualizado correctamente.', 'success')
    },
  })
  const deactivateMutation = useMutation({
    mutationFn: (id: number) => deactivateSupplier(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.suppliers.lists() })
      setSupplierToDeactivate(null)
      showToast('Proveedor desactivado correctamente.', 'success')
    },
  })

  const columns: TableColumn<Supplier>[] = [
    { key: 'name', header: 'Proveedor', render: (supplier) => supplier.nombre },
    { key: 'rut', header: 'RUT', render: (supplier) => supplier.rut },
    { key: 'email', header: 'Correo', render: (supplier) => supplier.email },
    {
      key: 'phone',
      header: 'Teléfono',
      render: (supplier) => supplier.telefono || '—',
    },
    {
      key: 'status',
      header: 'Estado',
      render: (supplier) => (
        <span
          className={`management-status ${supplier.activo ? 'management-status-active' : 'management-status-inactive'}`}
        >
          {supplier.activo ? 'Activo' : 'Inactivo'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Acciones',
      render: (supplier) =>
        canManage ? (
          <div className="management-row-actions">
            <button
              className="management-link-button"
              type="button"
              onClick={() => {
                setEditingSupplier(supplier)
                setFormOpen(true)
              }}
            >
              Editar
            </button>
            {supplier.activo && (
              <button
                className="management-link-button management-danger-button"
                type="button"
                onClick={() => setSupplierToDeactivate(supplier)}
              >
                Desactivar
              </button>
            )}
          </div>
        ) : (
          '—'
        ),
    },
  ]

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = new URLSearchParams(searchParams)
    if (searchDraft.trim()) next.set('q', searchDraft.trim())
    else next.delete('q')
    next.delete('page')
    setSearchParams(next)
  }

  function submitSupplier(input: SupplierInput) {
    if (editingSupplier) {
      updateMutation.mutate({ id: editingSupplier.proveedor_id, input })
    } else {
      createMutation.mutate(input)
    }
  }

  return (
    <section className="management-page" aria-labelledby="suppliers-title">
      <header className="management-heading">
        <div>
          <span className="inventory-overline">COMPRAS</span>
          <h1 id="suppliers-title">Proveedores</h1>
          <p>Administra proveedores para registrar compras de mercadería.</p>
        </div>
        {canManage && (
          <button
            className="primary-button"
            type="button"
            onClick={() => {
              setEditingSupplier(null)
              createMutation.reset()
              updateMutation.reset()
              setFormOpen(true)
            }}
          >
            Nuevo proveedor
          </button>
        )}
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

      {suppliersQuery.isPending && <p role="status">Cargando proveedores…</p>}
      {suppliersQuery.isError && (
        <div className="management-error" role="alert">
          <p>
            No se pudieron cargar los proveedores:{' '}
            {apiErrorMessage(suppliersQuery.error)}
          </p>
          <button type="button" onClick={() => void suppliersQuery.refetch()}>
            Reintentar
          </button>
        </div>
      )}
      {suppliersQuery.data && (
        <>
          <p className="management-result-count">
            {suppliersQuery.data.total} proveedor(es)
          </p>
          <Table
            columns={columns}
            rows={suppliersQuery.data.data}
            getRowKey={(supplier) => supplier.proveedor_id}
            caption="Proveedores registrados"
            emptyMessage="No hay proveedores que coincidan con los filtros."
          />
          <Pagination
            page={suppliersQuery.data.page}
            totalPages={suppliersQuery.data.totalPages}
            label="Paginación de proveedores"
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
        title={editingSupplier ? 'Editar proveedor' : 'Nuevo proveedor'}
        description="Completa los datos del proveedor. El RUT y correo deben ser únicos."
        onClose={() => {
          if (!createMutation.isPending && !updateMutation.isPending) {
            setFormOpen(false)
            setEditingSupplier(null)
          }
        }}
        className="management-modal"
      >
        <SupplierForm
          key={editingSupplier?.proveedor_id ?? 'new'}
          supplier={editingSupplier}
          pending={createMutation.isPending || updateMutation.isPending}
          error={
            createMutation.error
              ? apiErrorMessage(createMutation.error)
              : updateMutation.error
                ? apiErrorMessage(updateMutation.error)
                : null
          }
          onSubmit={submitSupplier}
        />
      </Modal>

      <Modal
        open={supplierToDeactivate !== null}
        title="Desactivar proveedor"
        description={`¿Desactivar a ${supplierToDeactivate?.nombre}? Las compras históricas se conservarán.`}
        onClose={() => {
          if (!deactivateMutation.isPending) setSupplierToDeactivate(null)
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
            onClick={() => setSupplierToDeactivate(null)}
          >
            Cancelar
          </button>
          <button
            className="danger-button"
            type="button"
            disabled={deactivateMutation.isPending || !supplierToDeactivate}
            onClick={() => {
              if (supplierToDeactivate)
                deactivateMutation.mutate(supplierToDeactivate.proveedor_id)
            }}
          >
            {deactivateMutation.isPending ? 'Desactivando…' : 'Confirmar'}
          </button>
        </div>
      </Modal>
    </section>
  )
}
