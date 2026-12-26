import { useState } from 'react'
import { Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { SearchBox, TableFooter } from '@/components/ui/listTools'
import { Switch } from '@/components/ui/Switch'
import { TableCard } from '@/components/ui/TableCard'
import { formatDateShort, formatMoney } from '@/lib/format'
import { useDebounce } from '@/lib/hooks/useDebounce'
import { confirm } from '@/store/useConfirmStore'
import { useExpenses, useExpenseStatus, type Expense } from './api'
import { openExpense } from './forms'

export function ExpensesPage() {
  const [search, setSearch] = useState('')
  const [deleted, setDeleted] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const { data, isLoading, isError, refetch } = useExpenses({ pageNumber: page, pageSize, search: useDebounce<string>(search), isActive: !deleted })
  const { mutateAsync: setStatus } = useExpenseStatus()
  const rows = data?.data ?? []
  const total = data?.totalCount ?? 0

  const toggle = (e: Expense) =>
    confirm({
      title: `${e.isActive ? 'Delete' : 'Restore'} expense`,
      message: `${e.category}, ${formatMoney(e.amount)}. Are you sure?`,
      confirmLabel: e.isActive ? 'Delete' : 'Restore',
      tone: e.isActive ? 'danger' : 'success',
      onConfirm: async () => { await setStatus({ id: e.id, isActive: !e.isActive }).catch(() => undefined) },
    })

  return (
    <>
      <PageHeader breadcrumb={[{ label: 'Home', to: '/dashboard' }, { label: 'Expenses' }]} title="Expenses" subtitle="Rent, electricity, salaries and other running costs."
        actions={<Button leftIcon={<Plus />} onClick={() => openExpense()}>New expense</Button>} />
      <TableCard title="Expense list" subtitle={`${total} in total`}
        actions={<SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Category or note" />}
        toolbar={<label className="ml-auto flex items-center gap-2 text-[12.6px] text-fg-muted"><Switch checked={deleted} onChange={(v) => { setDeleted(v); setPage(1) }} aria-label="Show deleted expenses" />Show deleted</label>}
        columns={[{ label: 'Date' }, { label: 'Category' }, { label: 'Paid by' }, { label: 'Amount', right: true }, { label: 'Actions', right: true }]}
        loading={isLoading} error={isError} onRetry={() => void refetch()} empty={!rows.length} emptyText="No expenses here"
        footer={<TableFooter page={page} pageSize={pageSize} total={total} totalPages={data?.totalPages ?? 0} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1) }} />}>
        {rows.map((e) => (
          <tr key={e.id}>
            <td className="whitespace-nowrap">{formatDateShort(e.date)}</td>
            <td><b>{e.category}</b><div className="text-[11.5px] text-fg-subtle">{e.note}</div></td>
            <td>{e.method === 'Upi' ? 'UPI' : e.method}</td>
            <td className="text-right font-semibold tabular-nums">{formatMoney(e.amount)}</td>
            <td>
              <div className="flex justify-end gap-1.5">
                {e.isActive && <IconButton type="button" size="sm" icon={<Pencil className="size-4" />} aria-label={`Edit ${e.category}`} onClick={() => openExpense(e)} />}
                <IconButton type="button" size="sm" icon={e.isActive ? <Trash2 className="size-4" /> : <RotateCcw className="size-4" />} aria-label={`${e.isActive ? 'Delete' : 'Restore'} ${e.category}`} onClick={() => toggle(e)} />
              </div>
            </td>
          </tr>
        ))}
      </TableCard>
    </>
  )
}
