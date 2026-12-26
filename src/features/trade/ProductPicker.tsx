import { useState, type KeyboardEvent } from 'react'
import { PackagePlus, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Checkbox } from '@/components/forms/controls'
import { Card, CardHeader } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pager } from '@/components/ui/listTools'
import { Skeleton } from '@/components/ui/Skeleton'
import { useStock, type StockRow } from '@/features/inventory/api'
import { cn } from '@/lib/cn'
import { formatMoney, formatQty } from '@/lib/format'
import { useDebounce } from '@/lib/hooks/useDebounce'

const PAGE_SIZE = 10

/** A table of products: tick to put one on the bill, untick to take it off. Quantities are set on the bill. */
export function ProductPicker({ sale, inCart, onAdd, onRemove }: {
  sale: boolean; inCart: (variantId: string) => number; onAdd: (rows: StockRow[]) => void; onRemove: (variantIds: string[]) => void
}) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const term = useDebounce<string>(search, 300)
  const { data, isLoading, isFetching } = useStock({ pageNumber: page, pageSize: PAGE_SIZE, search: term, filter: 'all' })
  const rows = data?.data ?? []
  const picked = (r: StockRow) => inCart(r.itemVariantId) > 0
  const soldOut = (r: StockRow) => sale && (r.quantity ?? 0) <= 0
  const available = rows.filter((r) => !soldOut(r))
  const allPicked = available.length > 0 && available.every(picked)

  const toggle = (r: StockRow) => {
    if (picked(r)) onRemove([r.itemVariantId])
    else if (!soldOut(r)) onAdd([r])
  }
  const addFirst = (e: KeyboardEvent) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    // Only when the list on screen is for what was typed.
    const first = term === search && !isFetching ? available[0] : undefined
    if (first) { onAdd([first]); setSearch(''); setPage(1) }
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader title="Add products" subtitle="Tick the products, or type a name or code and press Enter." />
      <div className="px-5 pt-4 max-sm:px-3.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
          <input autoFocus aria-label="Search products" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} onKeyDown={addFirst}
            placeholder="Search by product name or code"
            className="h-11 w-full rounded-md border border-line-strong bg-surface pl-10 pr-3 text-[14px] outline-none focus:border-brand-400" />
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2 px-5 py-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
      ) : !rows.length ? (
        <EmptyState size="sm" icon={<PackagePlus />} title={search ? 'No product matches' : 'No products yet'}
          action={<Link to="/products/items" className="font-semibold text-brand-600">Go to Items</Link>} />
      ) : (
        <div className={cn('px-5 py-4 max-sm:px-3.5', isFetching && 'opacity-60')}>
          <table className="w-full border-collapse text-[12.8px]">
            <thead className="bg-sunken">
              <tr className="text-left text-[11px] uppercase tracking-[.04em] text-fg-subtle">
                <th className="w-10 py-3 pl-3">
                  <Checkbox aria-label="Select all on this page" checked={allPicked} disabled={!available.length}
                    onChange={() => (allPicked ? onRemove(available.map((r) => r.itemVariantId)) : onAdd(available.filter((r) => !picked(r))))} />
                </th>
                <th className="px-3 py-3">Product</th>
                <th className="px-3 py-3 text-right">{sale ? 'Price' : 'Selling price'}</th>
                <th className="px-3 py-3 text-right">In stock</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.itemVariantId} onClick={() => toggle(r)}
                  className={cn('border-t border-line', soldOut(r) && !picked(r) ? 'cursor-not-allowed opacity-50' : 'cursor-pointer', picked(r) ? 'bg-brand-50' : 'hover:bg-sunken/60')}>
                  <td className="py-3 pl-3">
                    <Checkbox aria-label={`Select ${r.code}`} checked={picked(r)} disabled={soldOut(r) && !picked(r)}
                      onClick={(e) => e.stopPropagation()} onChange={() => toggle(r)} />
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-semibold">{r.itemName}</div>
                    <div className="text-[11.5px] text-fg-muted">{r.variantName} <span className="font-mono text-fg-subtle">· {r.code}</span></div>
                  </td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums">{r.sellingPrice == null ? <span className="font-normal text-fg-subtle">No price</span> : formatMoney(r.sellingPrice)}</td>
                  <td className={cn('px-3 py-3 text-right tabular-nums', (r.quantity ?? 0) === 0 ? 'text-danger' : r.isLow && 'text-warning')}>
                    {(r.quantity ?? 0) === 0 ? 'Out' : `${formatQty(r.quantity)} ${r.unit}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between gap-3">
            <p className="m-0 mt-3 text-[12px] text-fg-subtle">{data?.totalCount} products</p>
            <Pager page={page} totalPages={data?.totalPages ?? 0} onChange={setPage} />
          </div>
        </div>
      )}
    </Card>
  )
}
