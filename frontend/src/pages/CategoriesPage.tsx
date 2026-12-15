import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '@/features/catalog/api'
import type { Category } from '@/features/catalog/types'
import { apiErrorMessage } from '@/shared/api/errorMessage'
import { Modal, Table, type TableColumn, useToast } from '@/shared/ui'
import './ManagementPages.css'

export function CategoriesPage() {
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [name, setName] = useState('')
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null)

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: async ({ signal }) => (await listCategories(signal)).data,
  })
  const saveMutation = useMutation({
    mutationFn: (input: { id?: number; nombre: string }) =>
      input.id
        ? updateCategory(input.id, { nombre: input.nombre })
        : createCategory({ nombre: input.nombre }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['categories'] })
      setFormOpen(false)
      setEditing(null)
      setName('')
      showToast(
        editing
          ? 'Categoría actualizada correctamente.'
          : 'Categoría creada correctamente.',
        'success',
      )
    },
  })
  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteCategory(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['categories'] })
      setCategoryToDelete(null)
      showToast('Categoría eliminada correctamente.', 'success')
    },
  })

  const columns: TableColumn<Category>[] = [
    { key: 'name', header: 'Categoría', render: (category) => category.nombre },
    {
      key: 'actions',
      header: 'Acciones',
      render: (category) => (
        <div className="management-row-actions">
          <button
            className="management-link-button"
            type="button"
            onClick={() => {
              setEditing(category)
              setName(category.nombre)
              saveMutation.reset()
              setFormOpen(true)
            }}
          >
            Editar
          </button>
          <button
            className="management-link-button management-danger-button"
            type="button"
            onClick={() => setCategoryToDelete(category)}
          >
            Eliminar
          </button>
        </div>
      ),
    },
  ]

  function openCreate() {
    setEditing(null)
    setName('')
    saveMutation.reset()
    setFormOpen(true)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    saveMutation.mutate({
      ...(editing ? { id: editing.categoria_id } : {}),
      nombre: name.trim(),
    })
  }

  return (
    <section className="management-page" aria-labelledby="categories-title">
      <header className="management-heading">
        <div>
          <span className="inventory-overline">CATÁLOGO</span>
          <h1 id="categories-title">Categorías</h1>
          <p>Organiza los productos en categorías.</p>
        </div>
        <button className="primary-button" type="button" onClick={openCreate}>
          Nueva categoría
        </button>
      </header>

      {categoriesQuery.isPending && <p role="status">Cargando categorías…</p>}
      {categoriesQuery.isError && (
        <div className="management-error" role="alert">
          <p>
            No se pudieron cargar las categorías:{' '}
            {apiErrorMessage(categoriesQuery.error)}
          </p>
          <button type="button" onClick={() => void categoriesQuery.refetch()}>
            Reintentar
          </button>
        </div>
      )}
      {categoriesQuery.data && (
        <Table
          columns={columns}
          rows={categoriesQuery.data}
          getRowKey={(category) => category.categoria_id}
          caption="Categorías registradas"
          emptyMessage="Aún no hay categorías."
        />
      )}

      <Modal
        open={formOpen}
        title={editing ? 'Editar categoría' : 'Nueva categoría'}
        description="El nombre debe ser único."
        onClose={() => {
          if (!saveMutation.isPending) {
            setFormOpen(false)
            setEditing(null)
          }
        }}
        className="management-modal"
      >
        <form className="management-form" onSubmit={submit}>
          {saveMutation.error && (
            <div className="management-error" role="alert">
              {apiErrorMessage(saveMutation.error)}
            </div>
          )}
          <label className="management-field">
            <span>Nombre</span>
            <input
              required
              minLength={2}
              maxLength={100}
              value={name}
              disabled={saveMutation.isPending}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <div className="management-form-actions">
            <button
              className="primary-button"
              type="submit"
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending
                ? 'Guardando…'
                : editing
                  ? 'Guardar cambios'
                  : 'Crear categoría'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={categoryToDelete !== null}
        title="Eliminar categoría"
        description={`¿Eliminar la categoría ${categoryToDelete?.nombre}? No podrá eliminarse si tiene productos asociados.`}
        onClose={() => {
          if (!deleteMutation.isPending) setCategoryToDelete(null)
        }}
        className="management-modal"
      >
        {deleteMutation.error && (
          <div className="management-error" role="alert">
            {apiErrorMessage(deleteMutation.error)}
          </div>
        )}
        <div className="management-form-actions">
          <button
            className="secondary-button"
            type="button"
            disabled={deleteMutation.isPending}
            onClick={() => setCategoryToDelete(null)}
          >
            Cancelar
          </button>
          <button
            className="danger-button"
            type="button"
            disabled={deleteMutation.isPending || !categoryToDelete}
            onClick={() => {
              if (categoryToDelete) deleteMutation.mutate(categoryToDelete.categoria_id)
            }}
          >
            {deleteMutation.isPending ? 'Eliminando…' : 'Eliminar'}
          </button>
        </div>
      </Modal>
    </section>
  )
}
