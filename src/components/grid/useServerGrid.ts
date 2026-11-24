import { useMemo } from 'react'
import { useGridCore, type GridColumn } from 'pam-grid'
import { cn } from '@/lib/cn'
/** A serialisable filter object passed as a `filter=<json>` query param. */
type Filter = Record<string, unknown> | string | null | undefined

/** pam-grid only applies `align` to the header — the body `<td>` reads
 *  `className`, and `.pms-grid td { text-align:left }` (specificity 0,1,1)
 *  beats Tailwind's `.text-center`. pam-grid's own `.pam-text-*` classes
 *  (`:is(.pms-grid) .pam-text-*`, 0,2,0) win, so use those to line each
 *  column's cells up with its header (Status badges centred, amounts right). */
export function alignBodyToHeader<T extends object>(columns: GridColumn<T>[]): GridColumn<T>[] {
  return columns.map((c) => {
    const a = (c as { align?: string }).align
    if (!a || a === 'left' || a === 'start') return c
    const util = a === 'center' ? 'pam-text-center' : a === 'right' || a === 'end' ? 'pam-text-end' : ''
    if (!util) return c
    return { ...c, className: cn((c as { className?: string }).className, util) } as GridColumn<T>
  })
}

/** Grid-toolbar switch filter (pam-grid `SwitchFilter`) — a boolean toggle
 *  rendered inside the grid's own Filter dropdown, e.g. Collections'
 *  "Pending only". Read the resulting value back off `grid.switchQuery`. */
export interface GridSwitchFilter {
  key: string
  label: string
  queryParam: string
  defaultValue?: boolean
  trueValue?: string | number | boolean
  falseValue?: string | number | boolean
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRow = Record<string, any>

export interface ServerGridData {
  rows: unknown[]
  totalPages: number
  totalEntities: number
}

export interface ServerGridFetchParams {
  pageSize: number
  pageNumber: number
  searchString: string
  filter: Filter
}

/**
 * `useServerGrid` + `<ServerGridView>` (see ./ServerGrid) — the search /
 * pagination / sort / group / faceted-filter plumbing shared by
 * ExpensesListPage, lifted out so the Recurring Expense / Payment Request /
 * Collection lists reuse it. Split in two so the page owns its data hook
 * (rules-of-hooks): call `useServerGrid`, pass `params` to your list query,
 * feed the result back to `<ServerGridView data={…} />`.
 */
export function useServerGrid<Row extends object>(
  columns: GridColumn<Row>[],
  opts: {
    pageSize: number
    rowKey?: string
    /** Stable per-list id (e.g. 'employees') — remembers this grid's Bulk Data toggle across reloads. */
    gridId?: string
    addNewRecord?: { label: string; name: string; onClick: () => void }
    switchFiltersConfig?: GridSwitchFilter[]
  },
) {
  // The grid core owns the column state PamGrid renders from, so the body-cell alignment classes must be
  // on the columns handed to it (aligning only the PamGrid prop is not enough — see alignBodyToHeader).
  const alignedColumns = useMemo(() => alignBodyToHeader(columns), [columns])
  const grid = useGridCore<AnyRow>({
    columns: alignedColumns as unknown as GridColumn<AnyRow>[],
    rowKey: opts.rowKey ?? 'id',
    gridId: opts.gridId,
    serverMode: true,
    initialPageSize: opts.pageSize,
    addNewRecord: opts.addNewRecord,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    switchFiltersConfig: opts.switchFiltersConfig as any,
  })

  const filter = useMemo(
    () => ({
      dateFilter: null,
      filters: Object.entries(grid.facetFilters || {}).flatMap(([columnKey, items]) => {
        if (!items?.length) return []
        const column = (columns as unknown as GridColumn<AnyRow>[]).find((c) => c.key === columnKey)
        const apiKey = column?.facetedFilter?.key || columnKey
        return [{ column: apiKey, values: items.map((item) => item.id) }]
      }),
      sortFilters: grid.sortBy?.key
        ? [{ column: grid.sortBy.key, sortDescending: grid.sortBy.dir === 'desc' }]
        : [],
      advanceFilters: Object.values(grid.advanceFilters || {}),
      groupByColumn: grid.groupBy ? grid.groupBy.key : null,
    }),
    [grid.sortBy, grid.advanceFilters, grid.groupBy, grid.facetFilters, columns],
  )

  const params: ServerGridFetchParams = {
    pageSize: grid.pageSize,
    pageNumber: grid.page,
    searchString: grid.debouncedSearch,
    filter,
  }

  return { grid, params }
}
