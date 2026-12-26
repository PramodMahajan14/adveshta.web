import { useMemo, type ReactNode } from 'react'
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query'
import { Eye, Pencil, RotateCcw, Trash2 } from 'lucide-react'
import type { GridColumn } from 'pam-grid'
import { Badge } from '@/components/ui/Badge'
import { PageHeader, type Crumb } from '@/components/layout/PageHeader'
import { ServerGridView } from '@/components/grid/ServerGrid'
import { useServerGrid } from '@/components/grid/useServerGrid'
import { confirm } from '@/store/useConfirmStore'
import type { ListParams, ListResult } from './api'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRow = Record<string, any>
export const PAGE_SIZE = 10

/** The Status column every master shares. */
export const statusColumn = <T extends { isActive: boolean }>(): GridColumn<T> => ({
  key: 'isActive', title: 'Status', order: 99, align: 'center', sortable: true, groupable: true, pinned: 'right',
  render: (row) => <Badge tone={row.isActive ? 'success' : 'danger'}>{row.isActive ? 'Active' : 'Inactive'}</Badge>,
})

export const homeInventoryCrumbs = (current: string, extra: Crumb[] = []): Crumb[] => [
  { label: 'Home', to: '/dashboard' },
  { label: 'Inventory' },
  ...extra,
  { label: current },
]

export const settingsCrumbs = (current: string): Crumb[] => [
  { label: 'Home', to: '/dashboard' },
  { label: 'Settings', to: '/settings' },
  { label: current },
]

interface Props<T extends { id: string; isActive: boolean }> {
  /** Singular label for confirm dialogs, e.g. "Item Category". */
  entity: string
  addLabel: string
  columns: GridColumn<T>[]
  useList: (p: ListParams) => UseQueryResult<ListResult<T>>
  useSetStatus: () => UseMutationResult<void, unknown, { id: string; isActive: boolean }>
  onAdd: () => void
  onEdit: (row: T) => void
  onView?: (row: T) => void
  /** Row can't be edited (e.g. a built-in unit). */
  isEditable?: (row: T) => boolean
  /** Row is protected from deletion (e.g. an item that still has variants). */
  isDeletable?: (row: T) => boolean
  extraParams?: Partial<ListParams>
  /** Page chrome (breadcrumb); omit when the grid is embedded in another page. */
  breadcrumb?: Crumb[]
}

/** The reference's list page, once: pam-grid in server mode, Active/In-Active switch, row actions, delete⇄restore confirm. */
export function MasterGrid<T extends { id: string; isActive: boolean }>(p: Props<T>) {
  const { grid, params } = useServerGrid(p.columns, {
    pageSize: PAGE_SIZE,
    addNewRecord: { label: p.addLabel, name: `New ${p.entity}`, onClick: p.onAdd },
    switchFiltersConfig: [{ key: 'isActive', label: 'In-Active', queryParam: 'isActive', defaultValue: false }],
  })
  // The switch starts unchecked (undefined) → Active-only until the user asks for inactive rows.
  const showInactive = grid.switchFilters?.isActive === true

  const { data, isLoading, isFetching } = p.useList({
    pageSize: params.pageSize, pageNumber: params.pageNumber, search: params.searchString, isActive: !showInactive, ...p.extraParams,
  })
  console.log(data)
  // Belt-and-braces: honour Active/In-Active client-side too, even if the API ignores `isActive`.
  const rows = useMemo(() => (data ? { ...data, rows: data.rows } : undefined), [data, showInactive])

  const { mutateAsync: setStatus } = p.useSetStatus()
  const toggle = (row: T) =>
    confirm({
      title: `${row.isActive ? 'Delete' : 'Restore'} ${p.entity}`,
      message: `Are you sure you want to ${row.isActive ? 'delete' : 'restore'} this ${p.entity.toLowerCase()}?`,
      confirmLabel: row.isActive ? 'Delete' : 'Restore',
      tone: row.isActive ? 'danger' : 'success',
      onConfirm: async () => { await setStatus({ id: row.id, isActive: !row.isActive }).catch(() => undefined) },
    })

  const actions = [
    ...(p.onView ? [{ label: 'View', icon: <Eye size={16} />, onClick: (r: AnyRow) => p.onView!(r as T), isVisible: (r: AnyRow) => (r as T).isActive }] : []),
    { label: 'Edit', icon: <Pencil size={16} />, onClick: (r: AnyRow) => p.onEdit(r as T), isVisible: (r: AnyRow) => (r as T).isActive && (p.isEditable?.(r as T) ?? true) },
    { label: 'Delete', icon: <Trash2 size={16} />, onClick: (r: AnyRow) => toggle(r as T), isVisible: (r: AnyRow) => (r as T).isActive && (p.isDeletable?.(r as T) ?? true) },
    { label: 'Restore', icon: <RotateCcw size={16} />, onClick: (r: AnyRow) => toggle(r as T), isVisible: (r: AnyRow) => !(r as T).isActive },
  ]

  const grid_: ReactNode = (
    <ServerGridView columns={p.columns} grid={grid} data={rows} loading={isLoading} isFetching={isFetching} actions={actions} />
  )
  return (
    <>
      {p.breadcrumb && <PageHeader breadcrumb={p.breadcrumb} />}
      {grid_}
    </>
  )
}
