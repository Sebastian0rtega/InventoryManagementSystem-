type PaginationProps = {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  label?: string
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  label = 'Paginación',
}: PaginationProps) {
  if (totalPages <= 1) {
    return null
  }

  return (
    <nav className="shared-pagination" aria-label={label}>
      <button
        className="secondary-button"
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Anterior
      </button>
      <span>
        Página {page} de {totalPages}
      </span>
      <button
        className="secondary-button"
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Siguiente
      </button>
    </nav>
  )
}
