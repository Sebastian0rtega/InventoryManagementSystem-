import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  createProduct,
  deactivateProduct,
  listCategories,
  listProducts,
  updateProduct,
} from '@/features/catalog/api'
import type { Product, ProductInput } from '@/features/catalog/types'
import { apiErrorMessage } from '@/shared/api/errorMessage'
import { Modal, Pagination, Table, type TableColumn, useToast } from '@/shared/ui'
import './ManagementPages.css'

const pageLimit = 20
const money = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

export function ProductsPage() {
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchDraft, setSearchDraft] = useState(searchParams.get('q') ?? '')
  const [status, setStatus] = useState(searchParams.get('active') ?? 'true')
  const [categoryFilter, setCategoryFilter] = useState(
    searchParams.get('categoryId') ?? '',
  )
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [productToDeactivate, setProductToDeactivate] = useState<Product | null>(null)
  const [values, setValues] = useState({
    categoryId: 0,
    sku: '',
    barcode: '',
    name: '',
    description: '',
    purchasePrice: 0,
    salePrice: 0,
    active: true,
  })

  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const search = searchParams.get('q')
  const listParams = useMemo(
    () => ({
      ...(search ? { search } : {}),
      ...(status === 'all' ? {} : { active: status === 'true' }),
      ...(categoryFilter ? { categoryId: Number(categoryFilter) } : {}),
      page,
      limit: pageLimit,
    }),
    [categoryFilter, page, search, status],
  )

  const productsQuery = useQuery({
    queryKey: ['products', 'list', listParams],
    queryFn: async ({ signal }) => (await listProducts(listParams, signal)).data,
  })
  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: async ({ signal }) => (await listCategories(signal)).data,
  })
  const saveMutation = useMutation({
    mutationFn: (input: ProductInput) =>
      editing ? updateProduct(editing.producto_id, input) : createProduct(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['categories'] }),
      ])
      setFormOpen(false)
      setEditing(null)
      showToast(
        editing
          ? 'Producto actualizado correctamente.'
          : 'Producto creado correctamente.',
        'success',
      )
    },
  })
  const deactivateMutation = useMutation({
    mutationFn: (id: number) => deactivateProduct(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['products'] })
      setProductToDeactivate(null)
      showToast('Producto desactivado correctamente.', 'success')
    },
  })

  const columns: TableColumn<Product>[] = [
    { key: 'name', header: 'Producto', render: (product) => product.nombre },
    { key: 'sku', header: 'SKU', render: (product) => product.sku },
    {
      key: 'category',
      header: 'Categoría',
      render: (product) => product.categoria?.nombre ?? '—',
    },
    {
      key: 'purchase',
      header: 'Costo',
      render: (product) => money.format(Number(product.precio_compra)),
    },
    {
      key: 'sale',
      header: 'Venta',
      render: (product) => money.format(Number(product.precio_venta)),
    },
    {
      key: 'status',
      header: 'Estado',
      render: (product) => (
        <span
          className={`management-status ${product.activo ? 'management-status-active' : 'management-status-inactive'}`}
        >
          {product.activo ? 'Activo' : 'Inactivo'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Acciones',
      render: (product) => (
        <div className="management-row-actions">
          <button
            className="management-link-button"
            type="button"
            onClick={() => openEdit(product)}
          >
            Editar
          </button>
          {product.activo && (
            <button
              className="management-link-button management-danger-button"
              type="button"
              onClick={() => setProductToDeactivate(product)}
            >
              Desactivar
            </button>
          )}
        </div>
      ),
    },
  ]

  function openCreate() {
    setEditing(null)
    setValues({
      categoryId: categoriesQuery.data?.[0]?.categoria_id ?? 0,
      sku: '',
      barcode: '',
      name: '',
      description: '',
      purchasePrice: 0,
      salePrice: 0,
      active: true,
    })
    saveMutation.reset()
    setFormOpen(true)
  }

  function openEdit(product: Product) {
    setEditing(product)
    setValues({
      categoryId: product.categoria_id,
      sku: product.sku,
      barcode: product.codigo_barras ?? '',
      name: product.nombre,
      description: product.descripcion ?? '',
      purchasePrice: Number(product.precio_compra),
      salePrice: Number(product.precio_venta),
      active: product.activo,
    })
    saveMutation.reset()
    setFormOpen(true)
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (searchDraft.trim()) next.set('q', searchDraft.trim())
      else next.delete('q')
      next.delete('page')
      return next
    })
  }

  function submitProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    saveMutation.mutate({
      categoryId: values.categoryId,
      sku: values.sku.trim(),
      ...(values.barcode.trim()
        ? { barcode: values.barcode.trim() }
        : { barcode: null }),
      name: values.name.trim(),
      ...(values.description.trim()
        ? { description: values.description.trim() }
        : { description: null }),
      purchasePrice: values.purchasePrice,
      salePrice: values.salePrice,
      active: values.active,
    })
  }

  return (
    <section className="management-page" aria-labelledby="products-title">
      <header className="management-heading">
        <div>
          <span className="inventory-overline">CATÁLOGO</span>
          <h1 id="products-title">Productos</h1>
          <p>Administra el catálogo y los precios de venta y compra.</p>
        </div>
        <button className="primary-button" type="button" onClick={openCreate}>
          Nuevo producto
        </button>
      </header>

      <form className="management-filters" onSubmit={submitSearch}>
        <label className="management-field management-search-field">
          <span>Buscar por nombre, SKU o código de barras</span>
          <input
            type="search"
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
          />
        </label>
        <label className="management-field">
          <span>Categoría</span>
          <select
            value={categoryFilter}
            onChange={(event) => {
              setCategoryFilter(event.target.value)
              setSearchParams((current) => {
                const next = new URLSearchParams(current)
                if (event.target.value) next.set('categoryId', event.target.value)
                else next.delete('categoryId')
                next.delete('page')
                return next
              })
            }}
          >
            <option value="">Todas</option>
            {(categoriesQuery.data ?? []).map((category) => (
              <option key={category.categoria_id} value={category.categoria_id}>
                {category.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="management-field">
          <span>Estado</span>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setSearchParams((current) => {
                const next = new URLSearchParams(current)
                next.set('active', event.target.value)
                next.delete('page')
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

      {productsQuery.isPending && <p role="status">Cargando productos…</p>}
      {productsQuery.isError && (
        <div className="management-error" role="alert">
          <p>
            No se pudieron cargar los productos: {apiErrorMessage(productsQuery.error)}
          </p>
          <button type="button" onClick={() => void productsQuery.refetch()}>
            Reintentar
          </button>
        </div>
      )}
      {productsQuery.data && (
        <>
          <p className="management-result-count">
            {productsQuery.data.total} producto(s)
          </p>
          <Table
            columns={columns}
            rows={productsQuery.data.items}
            getRowKey={(product) => product.producto_id}
            caption="Catálogo de productos"
            emptyMessage="No hay productos que coincidan con los filtros."
          />
          <Pagination
            page={productsQuery.data.page}
            totalPages={Math.ceil(productsQuery.data.total / productsQuery.data.limit)}
            label="Paginación de productos"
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
        title={editing ? 'Editar producto' : 'Nuevo producto'}
        description="Los SKU y códigos de barras deben ser únicos."
        onClose={() => {
          if (!saveMutation.isPending) {
            setFormOpen(false)
            setEditing(null)
          }
        }}
        className="management-modal"
      >
        <form className="management-form" onSubmit={submitProduct}>
          {saveMutation.error && (
            <div className="management-error" role="alert">
              {apiErrorMessage(saveMutation.error)}
            </div>
          )}
          <div className="management-filters">
            <label className="management-field">
              <span>Categoría</span>
              <select
                required
                value={values.categoryId}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    categoryId: Number(event.target.value),
                  }))
                }
              >
                <option value={0}>Selecciona una categoría</option>
                {(categoriesQuery.data ?? []).map((category) => (
                  <option key={category.categoria_id} value={category.categoria_id}>
                    {category.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="management-field">
              <span>Nombre</span>
              <input
                required
                minLength={2}
                maxLength={100}
                value={values.name}
                onChange={(event) =>
                  setValues((current) => ({ ...current, name: event.target.value }))
                }
              />
            </label>
            <label className="management-field">
              <span>SKU</span>
              <input
                required
                maxLength={50}
                value={values.sku}
                onChange={(event) =>
                  setValues((current) => ({ ...current, sku: event.target.value }))
                }
              />
            </label>
            <label className="management-field">
              <span>Código de barras</span>
              <input
                maxLength={50}
                value={values.barcode}
                onChange={(event) =>
                  setValues((current) => ({ ...current, barcode: event.target.value }))
                }
              />
            </label>
            <label className="management-field">
              <span>Precio de compra</span>
              <input
                type="number"
                min={0.01}
                step="0.01"
                required
                value={values.purchasePrice}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    purchasePrice: Number(event.target.value),
                  }))
                }
              />
            </label>
            <label className="management-field">
              <span>Precio de venta</span>
              <input
                type="number"
                min={0.01}
                step="0.01"
                required
                value={values.salePrice}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    salePrice: Number(event.target.value),
                  }))
                }
              />
            </label>
            <label className="management-field">
              <span>Descripción</span>
              <input
                value={values.description}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
              />
            </label>
          </div>
          <label className="management-field">
            <span>
              <input
                type="checkbox"
                checked={values.active}
                onChange={(event) =>
                  setValues((current) => ({ ...current, active: event.target.checked }))
                }
              />{' '}
              Activo
            </span>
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
                  : 'Crear producto'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={productToDeactivate !== null}
        title="Desactivar producto"
        description={`¿Desactivar ${productToDeactivate?.nombre}? Se conservará el historial de inventario y ventas.`}
        onClose={() => {
          if (!deactivateMutation.isPending) setProductToDeactivate(null)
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
            onClick={() => setProductToDeactivate(null)}
          >
            Cancelar
          </button>
          <button
            className="danger-button"
            type="button"
            disabled={deactivateMutation.isPending || !productToDeactivate}
            onClick={() => {
              if (productToDeactivate)
                deactivateMutation.mutate(productToDeactivate.producto_id)
            }}
          >
            {deactivateMutation.isPending ? 'Desactivando…' : 'Confirmar'}
          </button>
        </div>
      </Modal>
    </section>
  )
}
