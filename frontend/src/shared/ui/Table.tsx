import type { ReactNode } from 'react'

export type TableColumn<T> = {
  key: string
  header: ReactNode
  render: (row: T) => ReactNode
  className?: string
}

type TableProps<T> = {
  columns: readonly TableColumn<T>[]
  rows: readonly T[]
  getRowKey: (row: T) => string | number
  caption?: string
  emptyMessage?: string
  className?: string
}

export function Table<T>({
  columns,
  rows,
  getRowKey,
  caption,
  emptyMessage = 'No hay registros.',
  className,
}: TableProps<T>) {
  return (
    <div className={`shared-table-scroll ${className ?? ''}`}>
      <table className="shared-table">
        {caption && <caption className="shared-table-caption">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={column.className}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td className="shared-table-empty" colSpan={columns.length}>
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={getRowKey(row)}>
                {columns.map((column) => (
                  <td key={column.key} className={column.className}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
