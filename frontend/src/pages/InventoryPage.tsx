import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  canAdjustInventory,
  canViewInventoryMovements,
} from '@/features/auth/permissions'
import {
  InventoryAdjustmentDialog,
  type AdjustmentSeed,
} from '@/features/inventory/InventoryAdjustmentDialog'
import {
  readPersistedStoreId,
  writePersistedStoreId,
} from '@/features/stores/storeFilterStorage'
import { useSession } from '@/features/auth/sessionContext'
import { adjustInventory, listInventory } from '@/features/inventory/api'
import { queryKeys } from '@/shared/api/queryKeys'
import type {
  InventoryAdjustmentInput,
  InventoryAdjustmentResponse,
} from '@/shared/api/types'
import { InventoryTable } from '@/pages/InventoryTable'
import { MovementsPanel } from '@/pages/MovementsPanel'
import {
  errorMessage,
  readListParams,
  sameFiltersExceptPage,
  type InventoryItem,
} from '@/pages/inventoryPageUtils'
import { InventoryFilters } from '@/pages/InventoryFilters'
import './InventoryPage.css'

function LoadingRows() {
  return (
    <div className="inventory-skeleton" role="status" aria-label="Cargando inventario">
      {Array.from({ length: 5 }, (_, index) => (
        <div className="inventory-skeleton-row" key={index}>
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
      ))}
    </div>
  )
}

type InventoryPageProps = {
  adjustmentOpenOnMount?: boolean
}

export function InventoryPage({ adjustmentOpenOnMount = false }: InventoryPageProps) {
  const { user } = useSession()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const urlSearch = searchParams.get('search') ?? ''
  const [searchInput, setSearchInput] = useState({
    source: urlSearch,
    value: urlSearch,
  })
  const searchDraft = searchInput.source === urlSearch ? searchInput.value : urlSearch
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null)
  const [adjustmentSeed, setAdjustmentSeed] = useState<AdjustmentSeed | null>(() =>
    adjustmentOpenOnMount ? {} : null,
  )
  const [adjustmentResult, setAdjustmentResult] =
    useState<InventoryAdjustmentResponse | null>(null)
  const params = useMemo(() => readListParams(searchParams), [searchParams])
  const canSelectStore = user?.rol.nombre_rol === 'ADMIN'
  const canAdjust = user ? canAdjustInventory(user.rol.nombre_rol) : false
  const canSeeMovements = user ? canViewInventoryMovements(user.rol.nombre_rol) : false
  const adjustmentMutation = useMutation({
    mutationFn: async (input: InventoryAdjustmentInput) =>
      (await adjustInventory(input)).data,
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.inventory.lists() }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.inventory.movementList(result.inventario.inventario_id),
        }),
      ])
      setAdjustmentResult(result)
      setAdjustmentSeed(null)
    },
  })

  const setUrlParams = useCallback(
    (
      changes: Record<string, string | number | undefined>,
      options: { resetPage?: boolean; replace?: boolean } = {},
    ) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          if (options.resetPage) {
            next.delete('page')
          }

          for (const [key, value] of Object.entries(changes)) {
            if (value === undefined || value === '') {
              next.delete(key)
            } else {
              next.set(key, String(value))
            }
          }

          return next
        },
        { replace: options.replace ?? false },
      )
    },
    [setSearchParams],
  )

  useEffect(() => {
    const value = searchDraft.trim()
    if (value === urlSearch) {
      return
    }

    const timeout = window.setTimeout(() => {
      setUrlParams({ search: value || undefined }, { resetPage: true, replace: true })
    }, 350)

    return () => window.clearTimeout(timeout)
  }, [searchDraft, setUrlParams, urlSearch])

  const inventoryQuery = useQuery({
    queryKey: queryKeys.inventory.list(params),
    queryFn: async ({ signal }) => (await listInventory(params, { signal })).data,
    placeholderData: (previousData, previousQuery) =>
      sameFiltersExceptPage(previousQuery?.queryKey, params) ? previousData : undefined,
  })

  const changeFilter = (changes: Record<string, string | number | undefined>) => {
    if (canSelectStore && 'storeId' in changes) {
      writePersistedStoreId(
        typeof changes.storeId === 'number' ? changes.storeId : undefined,
      )
    }
    setUrlParams(changes, { resetPage: true })
  }

  const restoredPersistedStore = useRef(false)
  useEffect(() => {
    if (!canSelectStore || restoredPersistedStore.current) {
      return
    }
    restoredPersistedStore.current = true
    if (searchParams.has('storeId')) {
      return
    }
    const persistedStoreId = readPersistedStoreId()
    if (persistedStoreId !== undefined) {
      setUrlParams({ storeId: persistedStoreId }, { replace: true })
    }
  }, [canSelectStore, searchParams, setUrlParams])

  const openAdjustment = (seed: AdjustmentSeed = {}) => {
    setAdjustmentResult(null)
    adjustmentMutation.reset()
    setAdjustmentSeed(seed)
  }

  const closeAdjustment = () => {
    setAdjustmentSeed(null)
    if (!adjustmentMutation.isPending) {
      adjustmentMutation.reset()
    }
  }

  return (
    <section className="inventory-page" aria-labelledby="inventory-title">
      <header className="inventory-page-heading">
        <div>
          <span className="inventory-overline">OPERACIONES</span>
          <h1 id="inventory-title">Inventario</h1>
          <p>Consulta existencias por tienda, estado y disponibilidad.</p>
        </div>
        <div className="inventory-heading-actions">
          <span className="inventory-total">
            {inventoryQuery.data
              ? `${inventoryQuery.data.total} registros`
              : 'Control de existencias'}
          </span>
          {canAdjust && (
            <button
              className="primary-button"
              type="button"
              onClick={() => openAdjustment()}
            >
              Ajustar stock
            </button>
          )}
        </div>
      </header>

      {adjustmentResult && (
        <div className="inventory-success" role="status" aria-live="polite">
          <div>
            <strong>Ajuste registrado correctamente.</strong>
            <p>
              {adjustmentResult.ajuste.tipo} de {adjustmentResult.ajuste.cantidad}{' '}
              unidad(es) de {adjustmentResult.ajuste.producto.nombre} en{' '}
              {adjustmentResult.ajuste.tienda.nombre}. Stock resultante:{' '}
              {adjustmentResult.inventario.stock_actual}.
            </p>
          </div>
          <button
            className="secondary-button"
            type="button"
            onClick={() => setAdjustmentResult(null)}
          >
            Cerrar
          </button>
        </div>
      )}

      <InventoryFilters
        params={params}
        searchValue={searchDraft}
        canSelectStore={canSelectStore}
        onSearchChange={(value) => setSearchInput({ source: urlSearch, value })}
        onFilterChange={changeFilter}
      />

      {inventoryQuery.isError && (
        <div className="inventory-error" role="alert">
          <div>
            <strong>No se pudo cargar el inventario</strong>
            <p>{errorMessage(inventoryQuery.error)}</p>
          </div>
          <button type="button" onClick={() => void inventoryQuery.refetch()}>
            Reintentar
          </button>
        </div>
      )}

      {inventoryQuery.isPending && <LoadingRows />}

      {inventoryQuery.data && (
        <>
          {inventoryQuery.isPlaceholderData && (
            <p className="inventory-page-transition" role="status">
              Cargando página {params.page}; se muestran temporalmente los resultados de
              la página anterior.
            </p>
          )}

          {inventoryQuery.data.data.length === 0 ? (
            <div className="inventory-empty" role="status">
              <strong>No hay resultados para estos filtros.</strong>
              <span>Prueba otra búsqueda o restablece los filtros.</span>
            </div>
          ) : (
            <InventoryTable
              items={inventoryQuery.data.data}
              canSeeMovements={canSeeMovements}
              canAdjust={canAdjust}
              onShowMovements={setSelectedItem}
              onAdjust={(item) =>
                openAdjustment({
                  product: item.producto,
                  storeId: item.tienda_id,
                  storeName: item.tienda.nombre,
                })
              }
            />
          )}

          <nav className="inventory-pagination" aria-label="Paginación del inventario">
            <span>
              Página {params.page} de {inventoryQuery.data.totalPages}
            </span>
            <div>
              <button
                className="secondary-button"
                type="button"
                disabled={params.page <= 1 || inventoryQuery.isFetching}
                onClick={() => setUrlParams({ page: params.page - 1 })}
              >
                Anterior
              </button>
              <button
                className="secondary-button"
                type="button"
                disabled={
                  params.page >= inventoryQuery.data.totalPages ||
                  inventoryQuery.isFetching
                }
                onClick={() => setUrlParams({ page: params.page + 1 })}
              >
                Siguiente
              </button>
            </div>
          </nav>

          {canSeeMovements && selectedItem && (
            <MovementsPanel
              item={selectedItem}
              pageSize={params.limit}
              onClose={() => setSelectedItem(null)}
            />
          )}
        </>
      )}

      {canAdjust && adjustmentSeed && (
        <InventoryAdjustmentDialog
          isAdmin={canSelectStore}
          warehouseStoreId={user?.tienda_id ?? 0}
          seed={
            adjustmentSeed.storeName || !user?.tienda?.nombre
              ? adjustmentSeed
              : { ...adjustmentSeed, storeName: user.tienda.nombre }
          }
          pending={adjustmentMutation.isPending}
          error={adjustmentMutation.error}
          onSubmit={(input) => adjustmentMutation.mutate(input)}
          onClose={closeAdjustment}
        />
      )}
    </section>
  )
}
