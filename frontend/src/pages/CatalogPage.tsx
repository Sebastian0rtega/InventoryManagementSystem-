import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { canManageCatalog } from '@/features/auth/permissions'
import { useSession } from '@/features/auth/sessionContext'
import {
  createCategory,
  createProduct,
  deleteCategory,
  deactivateProduct,
  listCategories,
  listProducts,
  updateCategory,
  updateProduct,
  type Category,
  type Product,
  type ProductInput,
} from '@/features/management/api'
import { queryKeys } from '@/shared/api/queryKeys'

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado.'
}

function ProductForm({
  product,
  categories,
  pending,
  onSubmit,
  onCancel,
}: {
  product: Product | null
  categories: Category[]
  pending: boolean
  onSubmit: (input: ProductInput) => void
  onCancel: () => void
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const barcode = String(form.get('barcode') ?? '').trim()
    const description = String(form.get('description') ?? '').trim()
    onSubmit({
      categoryId: Number(form.get('categoryId')),
      sku: String(form.get('sku')).trim(),
      barcode: barcode || null,
      name: String(form.get('name')).trim(),
      description: description || null,
      purchasePrice: Number(form.get('purchasePrice')),
      salePrice: Number(form.get('salePrice')),
      active:
        form.has('active') && String(form.get('active')) === 'false' ? false : true,
    })
  }

  return (
    <form className="management-card" onSubmit={submit}>
      <h2>{product ? 'Editar producto' : 'Nuevo producto'}</h2>
      <div className="management-form-grid">
        <label className="management-field">
          Nombre
          <input
            name="name"
            required
            maxLength={100}
            defaultValue={product?.nombre ?? ''}
          />
        </label>
        <label className="management-field">
          SKU
          <input name="sku" required maxLength={50} defaultValue={product?.sku ?? ''} />
        </label>
        <label className="management-field">
          Categoría
          <select name="categoryId" required defaultValue={product?.categoria_id ?? ''}>
            <option value="" disabled>
              Selecciona una categoría
            </option>
            {categories.map((category) => (
              <option key={category.categoria_id} value={category.categoria_id}>
                {category.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="management-field">
          Código de barras
          <input
            name="barcode"
            maxLength={50}
            defaultValue={product?.codigo_barras ?? ''}
          />
        </label>
        <label className="management-field">
          Precio de compra
          <input
            name="purchasePrice"
            type="number"
            min="0.01"
            step="0.01"
            required
            defaultValue={product?.precio_compra ?? ''}
          />
        </label>
        <label className="management-field">
          Precio de venta
          <input
            name="salePrice"
            type="number"
            min="0.01"
            step="0.01"
            required
            defaultValue={product?.precio_venta ?? ''}
          />
        </label>
        <label className="management-field">
          Descripción
          <textarea
            name="description"
            maxLength={2000}
            defaultValue={product?.descripcion ?? ''}
          />
        </label>
        {product && (
          <label className="management-field">
            Estado
            <select name="active" defaultValue={String(product.activo)}>
              <option value="true">Activo</option>
              <option value="false">Inactivo</option>
            </select>
          </label>
        )}
      </div>
      <div className="management-actions management-actions-spaced">
        <button className="management-button" type="submit" disabled={pending}>
          {pending ? 'Guardando…' : 'Guardar producto'}
        </button>
        <button
          className="management-button management-button-secondary"
          type="button"
          disabled={pending}
          onClick={onCancel}
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}

export function CatalogPage() {
  const { user } = useSession()
  const isAdmin = user ? canManageCatalog(user.rol.nombre_rol) : false
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('true')
  const [page, setPage] = useState(1)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [showProductForm, setShowProductForm] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [categoryName, setCategoryName] = useState('')
  const [confirmCategory, setConfirmCategory] = useState<number | null>(null)
  const [confirmProduct, setConfirmProduct] = useState<number | null>(null)

  const categoriesQuery = useQuery({
    queryKey: queryKeys.management.categories,
    queryFn: async ({ signal }) => (await listCategories({ signal })).data,
  })
  const productsQuery = useQuery({
    queryKey: queryKeys.management.productList({
      search,
      activeFilter,
      page,
    }),
    queryFn: async ({ signal }) =>
      (
        await listProducts(
          {
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(activeFilter !== 'all' ? { active: activeFilter === 'true' } : {}),
            page,
            limit: 20,
          },
          { signal },
        )
      ).data,
  })

  const refreshCatalog = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.management.products }),
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all }),
    ])
  }

  const saveProduct = useMutation({
    mutationFn: async ({ input, id }: { input: ProductInput; id?: number }) =>
      id ? updateProduct(id, input) : createProduct(input),
    onSuccess: async () => {
      await refreshCatalog()
      setShowProductForm(false)
      setEditingProduct(null)
    },
  })
  const removeProduct = useMutation({
    mutationFn: deactivateProduct,
    onSuccess: async () => {
      await refreshCatalog()
      setConfirmProduct(null)
    },
  })
  const saveCategory = useMutation({
    mutationFn: async ({ id, nombre }: { id?: number; nombre: string }) =>
      id ? updateCategory(id, nombre) : createCategory(nombre),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.management.categories })
      setEditingCategory(null)
      setCategoryName('')
    },
  })
  const removeCategory = useMutation({
    mutationFn: deleteCategory,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.management.categories })
      setConfirmCategory(null)
    },
  })

  function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nombre = categoryName.trim()
    if (nombre) {
      saveCategory.mutate({
        nombre,
        ...(editingCategory ? { id: editingCategory.categoria_id } : {}),
      })
    }
  }

  function submitProduct(input: ProductInput) {
    saveProduct.mutate({
      input,
      ...(editingProduct ? { id: editingProduct.producto_id } : {}),
    })
  }

  const operationError =
    saveProduct.error ??
    removeProduct.error ??
    saveCategory.error ??
    removeCategory.error

  return (
    <section className="management-page" aria-labelledby="catalog-title">
      <header className="management-heading">
        <div>
          <span className="management-overline">CATÁLOGO</span>
          <h1 id="catalog-title">Productos y categorías</h1>
          <p>Organiza el catálogo usado en compras, ventas e inventario.</p>
        </div>
        {isAdmin && (
          <button
            className="management-button"
            type="button"
            onClick={() => {
              setEditingProduct(null)
              setShowProductForm(true)
            }}
          >
            Nuevo producto
          </button>
        )}
      </header>

      {operationError && (
        <div className="management-feedback" role="alert">
          {message(operationError)}
        </div>
      )}

      {showProductForm && isAdmin && (
        <ProductForm
          key={editingProduct?.producto_id ?? 'new'}
          product={editingProduct}
          categories={categoriesQuery.data ?? []}
          pending={saveProduct.isPending}
          onSubmit={submitProduct}
          onCancel={() => {
            setShowProductForm(false)
            setEditingProduct(null)
          }}
        />
      )}

      <div className="management-toolbar">
        <label className="management-field">
          Buscar producto
          <input
            type="search"
            value={search}
            placeholder="Nombre, SKU o código de barras"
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
          {productsQuery.data ? `${productsQuery.data.total} productos` : 'Catálogo'}
        </span>
      </div>

      {productsQuery.isError && (
        <div className="management-feedback" role="alert">
          No se pudo cargar el catálogo. {message(productsQuery.error)}
          <button
            className="management-button management-button-secondary"
            type="button"
            onClick={() => void productsQuery.refetch()}
          >
            Reintentar
          </button>
        </div>
      )}
      {productsQuery.isPending && <p role="status">Cargando productos…</p>}
      {productsQuery.data && (
        <>
          {productsQuery.data.items.length === 0 ? (
            <div className="management-card management-empty">
              No hay productos que coincidan con los filtros.
            </div>
          ) : (
            <div className="management-table-wrap">
              <table className="management-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>SKU</th>
                    <th>Categoría</th>
                    <th>Compra</th>
                    <th>Venta</th>
                    <th>Estado</th>
                    {isAdmin && <th>Acciones</th>}
                  </tr>
                </thead>
                <tbody>
                  {productsQuery.data.items.map((product) => (
                    <tr key={product.producto_id}>
                      <td>
                        <strong>{product.nombre}</strong>
                        {product.codigo_barras && (
                          <div className="management-muted">
                            {product.codigo_barras}
                          </div>
                        )}
                      </td>
                      <td>{product.sku}</td>
                      <td>{product.categoria?.nombre ?? '—'}</td>
                      <td>{product.precio_compra}</td>
                      <td>{product.precio_venta}</td>
                      <td>
                        <span
                          className={`management-status${product.activo ? '' : ' management-status-inactive'}`}
                        >
                          {product.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      {isAdmin && (
                        <td>
                          <div className="management-actions">
                            <button
                              className="management-button management-button-secondary"
                              type="button"
                              onClick={() => {
                                setEditingProduct(product)
                                setShowProductForm(true)
                              }}
                            >
                              Editar
                            </button>
                            {product.activo &&
                              (confirmProduct === product.producto_id ? (
                                <>
                                  <button
                                    className="management-button management-button-danger"
                                    type="button"
                                    disabled={removeProduct.isPending}
                                    onClick={() =>
                                      removeProduct.mutate(product.producto_id)
                                    }
                                  >
                                    Confirmar baja
                                  </button>
                                  <button
                                    className="management-button management-button-secondary"
                                    type="button"
                                    onClick={() => setConfirmProduct(null)}
                                  >
                                    Cancelar
                                  </button>
                                </>
                              ) : (
                                <button
                                  className="management-button management-button-secondary"
                                  type="button"
                                  onClick={() => setConfirmProduct(product.producto_id)}
                                >
                                  Desactivar
                                </button>
                              ))}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <nav className="management-pagination" aria-label="Paginación de productos">
            <span>
              Página {productsQuery.data.page}; {productsQuery.data.total} resultados
            </span>
            <div className="management-actions">
              <button
                className="management-button management-button-secondary"
                type="button"
                disabled={page <= 1 || productsQuery.isFetching}
                onClick={() => setPage((value) => value - 1)}
              >
                Anterior
              </button>
              <button
                className="management-button management-button-secondary"
                type="button"
                disabled={
                  page * productsQuery.data.limit >= productsQuery.data.total ||
                  productsQuery.isFetching
                }
                onClick={() => setPage((value) => value + 1)}
              >
                Siguiente
              </button>
            </div>
          </nav>
        </>
      )}

      <section
        id="categories"
        className="management-card"
        aria-labelledby="categories-title"
      >
        <div className="management-heading">
          <div>
            <h2 id="categories-title">Categorías</h2>
            <p>Las categorías vinculadas a productos no se pueden eliminar.</p>
          </div>
        </div>
        {categoriesQuery.isError && (
          <div className="management-feedback" role="alert">
            No se pudieron cargar las categorías. {message(categoriesQuery.error)}
          </div>
        )}
        {categoriesQuery.isPending && <p role="status">Cargando categorías…</p>}
        {isAdmin && (
          <form className="management-toolbar" onSubmit={submitCategory}>
            <label className="management-field">
              {editingCategory ? 'Editar categoría' : 'Nueva categoría'}
              <input
                required
                maxLength={100}
                value={categoryName}
                onChange={(event) => setCategoryName(event.target.value)}
              />
            </label>
            <div className="management-actions">
              <button
                className="management-button"
                type="submit"
                disabled={saveCategory.isPending || !categoryName.trim()}
              >
                {saveCategory.isPending ? 'Guardando…' : 'Guardar categoría'}
              </button>
              {editingCategory && (
                <button
                  className="management-button management-button-secondary"
                  type="button"
                  onClick={() => {
                    setEditingCategory(null)
                    setCategoryName('')
                  }}
                >
                  Cancelar edición
                </button>
              )}
            </div>
          </form>
        )}
        {categoriesQuery.data && categoriesQuery.data.length === 0 ? (
          <p className="management-empty">Todavía no hay categorías.</p>
        ) : (
          <div className="management-table-wrap">
            <table className="management-table">
              <thead>
                <tr>
                  <th>Categoría</th>
                  {isAdmin && <th>Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {categoriesQuery.data?.map((category) => (
                  <tr key={category.categoria_id}>
                    <td>{category.nombre}</td>
                    {isAdmin && (
                      <td>
                        <div className="management-actions">
                          <button
                            className="management-button management-button-secondary"
                            type="button"
                            onClick={() => {
                              setEditingCategory(category)
                              setCategoryName(category.nombre)
                            }}
                          >
                            Editar
                          </button>
                          {confirmCategory === category.categoria_id ? (
                            <>
                              <button
                                className="management-button management-button-danger"
                                type="button"
                                disabled={removeCategory.isPending}
                                onClick={() =>
                                  removeCategory.mutate(category.categoria_id)
                                }
                              >
                                Confirmar
                              </button>
                              <button
                                className="management-button management-button-secondary"
                                type="button"
                                onClick={() => setConfirmCategory(null)}
                              >
                                Cancelar
                              </button>
                            </>
                          ) : (
                            <button
                              className="management-button management-button-secondary"
                              type="button"
                              onClick={() => setConfirmCategory(category.categoria_id)}
                            >
                              Eliminar
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  )
}
