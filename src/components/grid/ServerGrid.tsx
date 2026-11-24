import { useEffect, useMemo, type ReactNode } from 'react'
import { PamGrid, type GridColumn, type GridFetaures } from 'pam-grid'
import { Card } from '@/components/ui'
import { alignBodyToHeader, type ServerGridData } from './useServerGrid'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRow = Record<string, any>

/** Presentational half of the server-grid pair — see ./useServerGrid. */
export function ServerGridView<Row extends object>({
  columns,
  grid,
  data,
  loading,
  isFetching,
  rowKey = 'id',
  actions,
  actionsRender,
  isDropdown,
  classNames = "p-2",
  grouping = false,
}: {
  columns: GridColumn<Row>[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  grid: any
  data?: ServerGridData
  loading: boolean
  isFetching: boolean
  rowKey?: string
  actions?: GridFetaures<AnyRow>['actions']
  /** Custom actions-cell renderer (e.g. an app <DropdownMenu> with icons).
   *  When set, the grid's own dropdown is bypassed (`isDropdown` off). */
  actionsRender?: (row: AnyRow) => ReactNode
  isDropdown?: boolean
  classNames?: string
  /** Group-by control. Off unless a list opts in — only the lists that have it in marco.pms.web
   *  (Leave requests/types, Employees, Expenses, Payment & Recurring requests). Grouping is applied
   *  server-side: the chosen column is sent as `groupByColumn` in the list `filter`. */
  grouping?: boolean
}) {
  const dropdown = isDropdown ?? !actionsRender
  const resolvedActions = actionsRender ?? actions
  const alignedColumns = useMemo(
    () => alignBodyToHeader(columns) as unknown as GridColumn<AnyRow>[],
    [columns],
  )
  useEffect(() => {
    if (!data) return
    grid.setServerRows(data.rows as AnyRow[])
    grid.setServerTotalPages(data.totalPages)
    grid.setServerTotal(data.totalEntities)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  return (
    <Card className={`pam-grid-scope shadow-none ${classNames}`} style={{ minHeight: 420 }}>
      <PamGrid
        columns={alignedColumns}
        grid={grid}
        loading={loading}
        isFetching={isFetching && !loading}
        rowKey={rowKey}
        maxHeight="72vh"
        isDropdown={dropdown}
        features={
          {
            search: true,
            aggregation: true,
            grouping,
            pinning: true,
            pagination: true,
            resizing: true,
            reorder: true,
            columnVisibility: true,
            pageSizeSelector: true,
            // export: { formats: ['csv', 'excel'] },
            virtualized: true,
            ...(resolvedActions ? { actions: resolvedActions } : {}),
          } as GridFetaures<AnyRow>
        }
      />
    </Card>
  )
}
