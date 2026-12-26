import { Fragment, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, Boxes, ExternalLink, History, IndianRupee,
  MoreVertical, PackagePlus, PackageX, Scale, TriangleAlert, Wallet,
} from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { DropdownMenu, MenuItem } from '@/components/ui/DropdownMenu'
import { EmptyState } from '@/components/ui/EmptyState'
import { IconButton } from '@/components/ui/IconButton'
import { Pills, RowToggle, SearchBox, TableFooter } from '@/components/ui/listTools'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatCard, type StatTone } from '@/components/ui/StatCard'
import { cn } from '@/lib/cn'
import { formatMoney, formatQty } from '@/lib/format'
import { useDebounce } from '@/lib/hooks/useDebounce'
import { useExpandedRows } from '@/lib/hooks/useExpandedRows'
import { movementTitle, useStock, useStockHistory, useStockSummary, type StockFilter, type StockRow, type StockSort } from './api'
import { openAdjust, openHistory, openMinimum, openOpeningStock, openPrice } from './windows'

const crumbs = [{ label: 'Home', to: '/dashboard' }, { label: 'Inventory' }, { label: 'Stock' }]

/** One status per variant, the most urgent first. */
function statusOf(r: StockRow): { label: string; tone: 'neutral' | 'danger' | 'warning' | 'success' } {
  if (r.quantity == null) return { label: 'Not entered', tone: 'neutral' }
  if (r.quantity === 0) return { label: 'Out of stock', tone: 'danger' }
  if (r.isLow) return { label: 'Low stock', tone: 'warning' }
  return { label: 'In stock', tone: 'success' }
}

const valueOf = (r: StockRow) => (r.quantity == null || r.sellingPrice == null ? null : r.quantity * r.sellingPrice)

export function StockPage() {
  const [filter, setFilter] = useState<StockFilter>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<{ by: StockSort; desc: boolean }>({ by: 'product', desc: false })
  const { data, isLoading, isFetching, isError, refetch } = useStock({
    pageNumber: page, pageSize, search: useDebounce<string>(search), filter, sort: sort.by, desc: sort.desc,
  })
  const rows = data?.data ?? []
  const { open, toggle, setOpen } = useExpandedRows()
  const allOpen = rows.length > 0 && rows.every((r) => open.has(r.itemVariantId))
  const total = data?.totalCount ?? 0
  // Saving can leave the current page empty (e.g. the last "not entered" row), so step back.
  if (data && !isFetching && page > 1 && page > data.totalPages) setPage(Math.max(1, data.totalPages))

  const show = (next: StockFilter) => { setFilter(next); setPage(1) }
  const sortBy = (by: StockSort) => { setSort((s) => ({ by, desc: s.by === by ? !s.desc : false })); setPage(1) }

  return (
    <>
      <PageHeader breadcrumb={crumbs} title="Stock" subtitle="What you have, what it sells for, and what is running out."
        actions={<Button leftIcon={<PackagePlus />} onClick={() => openOpeningStock()}>Enter opening stock</Button>} />

      <Summary active={filter} onPick={show} />

      <Card className="overflow-hidden">
        <CardHeader title="Products in stock" subtitle={`${total} ${total === 1 ? 'variant' : 'variants'} · click a row to see details and history`}
          actions={<SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search item or code" />} />
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <Pills<StockFilter> value={filter} onChange={show}
            options={[{ value: 'all', label: 'All' }, { value: 'low', label: 'Low' }, { value: 'out', label: 'Out of stock' }, { value: 'none', label: 'Not entered' }]} />
          {rows.length > 0 && (
            <Button size="sm" variant="ghost" onClick={() => setOpen(allOpen ? new Set() : new Set(rows.map((r) => r.itemVariantId)))}>
              {allOpen ? 'Collapse all' : 'Expand all'}
            </Button>
          )}
        </div>

        {isError ? (
          <EmptyState icon={<TriangleAlert />} title="Stock could not be loaded" description="Check that the API is running and up to date."
            action={<Button variant="secondary" onClick={() => void refetch()}>Try again</Button>} />
        ) : isLoading ? (
          <div className="flex flex-col gap-2 p-3">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
        ) : !rows.length ? (
          <EmptyState icon={<Boxes />}
            title={search || filter !== 'all' ? 'Nothing matches' : 'No variants yet'}
            description={search || filter !== 'all' ? 'Try another search or filter.' : 'Add items and their variants, then enter your stock here.'}
            action={search || filter !== 'all'
              ? <Button variant="secondary" onClick={() => { setSearch(''); show('all') }}>Clear filters</Button>
              : <Link to="/products/items" className="font-semibold text-brand-600">Go to Items</Link>} />
        ) : (
          <div aria-busy={isFetching} className={cn('transition-opacity', isFetching && 'opacity-60')}>
            <div className="hidden px-3 py-5 md:block">
              <div>
                <table className="w-full border-collapse text-[12.8px]">
                  <thead className="bg-sunken">
                    <tr className="text-left text-[11px] uppercase tracking-[.04em] text-fg-subtle">
                      <th className="w-12 py-3 pl-5"><span className="sr-only">Details</span></th>
                      <SortHeader label="Product" by="product" sort={sort} onSort={sortBy} />
                      <th className="px-4 py-3 font-bold">Status</th>
                      <SortHeader label="In stock" by="quantity" sort={sort} onSort={sortBy} right />
                      <SortHeader label="Selling price" by="price" sort={sort} onSort={sortBy} right />
                      <th className="hidden px-4 py-3 text-right font-bold lg:table-cell">Value</th>
                      <th className="py-3 pl-4 pr-5 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const expanded = open.has(r.itemVariantId)
                      return (
                        <Fragment key={r.itemVariantId}>
                          {/* A click anywhere on the row opens it, except on its own links and buttons. */}
                          <tr onClick={(e) => { if (!(e.target as HTMLElement).closest('a, button, [role=menu]')) toggle(r.itemVariantId) }}
                            className={cn('cursor-pointer border-t border-line hover:bg-sunken/60', expanded && 'bg-sunken/60')}>
                            <td className="py-3.5 pl-5"><RowToggle expanded={expanded} label={r.code} onClick={() => toggle(r.itemVariantId)} /></td>
                            <td className="px-4 py-3.5"><Product row={r} /></td>
                            <td className="px-4 py-3.5"><Badge tone={statusOf(r).tone} dot>{statusOf(r).label}</Badge></td>
                            <td className="px-4 py-3.5 text-right"><Quantity row={r} /></td>
                            <td className="px-4 py-3.5 text-right"><Price row={r} /></td>
                            <td className="hidden px-4 py-3.5 text-right tabular-nums lg:table-cell">{formatMoney(valueOf(r))}</td>
                            <td className="py-3.5 pl-4 pr-5"><Actions row={r} /></td>
                          </tr>
                          {expanded && (
                            <tr className="bg-sunken/60">
                              <td colSpan={7} className="pb-5 pl-[68px] pr-5 pt-1"><Details row={r} /></td>
                            </tr>
                          )}
                        </Fragment>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Phones get one card per variant instead of a sideways-scrolling table. */}
            <ul className="m-0 list-none p-0 md:hidden">
              {rows.map((r) => (
                <li key={r.itemVariantId} className="border-t border-line p-4 first:border-0">
                  <div className="flex items-start justify-between gap-2">
                    <Product row={r} />
                    <Badge tone={statusOf(r).tone} dot>{statusOf(r).label}</Badge>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-[12.8px]">
                    <div><div className="text-[11px] uppercase text-fg-subtle">In stock</div><Quantity row={r} /></div>
                    <div className="text-right"><div className="text-[11px] uppercase text-fg-subtle">Selling price</div><Price row={r} /></div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <RowToggle expanded={open.has(r.itemVariantId)} label={r.code} onClick={() => toggle(r.itemVariantId)} />
                    <Actions row={r} />
                  </div>
                  {open.has(r.itemVariantId) && <div className="mt-3"><Details row={r} /></div>}
                </li>
              ))}
            </ul>
          </div>
        )}

        <TableFooter page={page} pageSize={pageSize} total={total} totalPages={data?.totalPages ?? 0} onPage={setPage}
          onPageSize={(n) => { setPageSize(n); setPage(1) }} />
      </Card>
    </>
  )
}

/** The totals; the three problem cards also filter the list. */
function Summary({ active, onPick }: { active: StockFilter; onPick: (f: StockFilter) => void }) {
  const { data } = useStockSummary()
  const cards: { label: string; value: ReactNode; icon: ReactNode; tone: StatTone; filter?: StockFilter }[] = [
    { label: 'Stock value (selling price)', value: data ? formatMoney(data.stockValue) : '…', icon: <Wallet />, tone: 'brand' },
    { label: 'Low stock', value: data?.low ?? '…', icon: <AlertTriangle />, tone: 'warning', filter: 'low' },
    { label: 'Out of stock', value: data?.out ?? '…', icon: <PackageX />, tone: 'danger', filter: 'out' },
    { label: 'Not entered yet', value: data?.notEntered ?? '…', icon: <Boxes />, tone: 'info', filter: 'none' },
  ]

  return (
    <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((c) => {
        const card = <StatCard icon={c.icon} tone={c.tone} value={c.value} label={c.label} className={cn('h-full !p-4', c.filter === active && 'border-brand-400')} />
        return c.filter ? (
          <button key={c.label} type="button" aria-pressed={c.filter === active} onClick={() => onPick(c.filter === active ? 'all' : c.filter!)} className="text-left">{card}</button>
        ) : (
          <div key={c.label}>{card}</div>
        )
      })}
    </div>
  )
}

function SortHeader({ label, by, sort, onSort, right }: {
  label: string; by: StockSort; sort: { by: StockSort; desc: boolean }; onSort: (by: StockSort) => void; right?: boolean
}) {
  const on = sort.by === by
  const Icon = !on ? ArrowUpDown : sort.desc ? ArrowDown : ArrowUp
  return (
    <th aria-sort={on ? (sort.desc ? 'descending' : 'ascending') : 'none'} className={cn('px-4 py-3', right && 'text-right')}>
      <button type="button" onClick={() => onSort(by)} className={cn('inline-flex items-center gap-1 font-bold uppercase tracking-[.04em] hover:text-fg', on && 'text-fg')}>
        {label}<Icon className="size-3" />
      </button>
    </th>
  )
}

function Product({ row: r }: { row: StockRow }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-md bg-brand-50 text-[11.5px] font-bold text-brand-700">{r.itemName.slice(0, 2).toUpperCase()}</span>
      <div className="min-w-0">
        <Link to={`/products/items/${r.itemId}`} className="block truncate text-[13px] font-semibold hover:text-brand-600">{r.itemName}</Link>
        <div className="truncate text-[11.8px] text-fg-muted">{r.variantName} <span className="font-mono text-fg-subtle">· {r.code}</span></div>
      </div>
    </div>
  )
}

function Quantity({ row: r }: { row: StockRow }) {
  return (
    <>
      <div className="font-semibold tabular-nums">{r.quantity == null ? <span className="font-normal text-fg-subtle">—</span> : `${formatQty(r.quantity)} ${r.unit}`}</div>
      {r.minimumStock > 0 && <div className="text-[11.3px] text-fg-subtle">Alert at {formatQty(r.minimumStock)}</div>}
    </>
  )
}

function Price({ row: r }: { row: StockRow }) {
  return (
    <button type="button" onClick={() => openPrice(r)} title="Change selling price" className="font-semibold tabular-nums hover:text-brand-600">
      {r.sellingPrice == null
        ? <span className="inline-flex items-center gap-1 text-brand-600"><IndianRupee className="size-3" />Set price</span>
        : <>{formatMoney(r.sellingPrice)}<span className="font-normal text-fg-subtle"> / {r.unit}</span></>}
    </button>
  )
}

/** Loaded only when a row is opened. */
function Details({ row: r }: { row: StockRow }) {
  const { data, isLoading, isError } = useStockHistory(r.itemVariantId)
  const movements = data ?? []
  const lastCost = movements.find((m) => m.unitCost != null)?.unitCost
  const facts = [
    ['Stock value', formatMoney(valueOf(r))],
    ['Low stock alert', r.minimumStock > 0 ? `${formatQty(r.minimumStock)} ${r.unit}` : 'Off'],
    ['Purchase cost', lastCost == null ? '—' : `${formatMoney(lastCost)} / ${r.unit}`],
  ]

  return (
    <div className="grid gap-6 border-t border-line pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-10">
      <section>
        <h3 className="m-0 mb-2 text-[11px] font-bold uppercase tracking-[.05em] text-fg-subtle">Details</h3>
        <dl className="m-0">
          {facts.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-b border-line py-2 text-[12.8px] last:border-0">
              <dt className="text-fg-muted">{label}</dt>
              <dd className="m-0 font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-2 flex flex-wrap gap-1">
          <Button size="sm" variant="ghost" className="text-brand-600" leftIcon={<TriangleAlert />} onClick={() => openMinimum(r)}>Set alert</Button>
          <Button size="sm" variant="ghost" className="text-brand-600" leftIcon={<IndianRupee />} onClick={() => openPrice(r)}>Change price</Button>
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between gap-3">
          <h3 className="m-0 text-[11px] font-bold uppercase tracking-[.05em] text-fg-subtle">Recent movements</h3>
          {movements.length > 3 && <button type="button" onClick={() => openHistory(r)} className="text-[12px] font-semibold text-brand-600">View all</button>}
        </div>
        {isLoading ? <Skeleton className="h-16 w-full" /> : isError ? (
          <p className="m-0 text-[12.6px] text-danger">History could not be loaded.</p>
        ) : !movements.length ? (
          <p className="m-0 text-[12.6px] text-fg-muted">No stock has been recorded yet.</p>
        ) : (
          <ul className="m-0 list-none p-0">
            {movements.slice(0, 3).map((m) => (
              <li key={m.id} className="flex items-center gap-3 border-b border-line py-2 text-[12.6px] last:border-0">
                <span aria-hidden className={cn('size-2 shrink-0 rounded-full', m.quantity > 0 ? 'bg-success' : 'bg-danger')} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{movementTitle(m)}</div>
                  <div className="text-[11.5px] text-fg-subtle">{new Date(m.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <div className={cn('font-bold', m.quantity > 0 ? 'text-success' : 'text-danger')}>{m.quantity > 0 ? '+' : ''}{formatQty(m.quantity)}</div>
                  <div className="text-[11.5px] text-fg-subtle">Balance {formatQty(m.balanceAfter)}</div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function Actions({ row: r }: { row: StockRow }) {
  const navigate = useNavigate()
  return (
    <div className="flex items-center justify-end gap-1.5">
      {r.quantity == null
        ? <Button size="sm" leftIcon={<PackagePlus />} onClick={() => openOpeningStock(r)}>Add stock</Button>
        : <Button size="sm" variant="secondary" leftIcon={<Scale />} onClick={() => openAdjust(r)}>Correct</Button>}
      <DropdownMenu align="end" trigger={<IconButton type="button" size="sm" icon={<MoreVertical className="size-4" />} aria-label={`More actions for ${r.code}`} />}>
        <MenuItem icon={<IndianRupee />} onClick={() => openPrice(r)}>Selling price</MenuItem>
        <MenuItem icon={<TriangleAlert />} onClick={() => openMinimum(r)}>Low stock alert</MenuItem>
        <MenuItem icon={<History />} onClick={() => openHistory(r)}>History</MenuItem>
        <MenuItem icon={<ExternalLink />} onClick={() => navigate(`/products/items/${r.itemId}`)}>Open item</MenuItem>
      </DropdownMenu>
    </div>
  )
}
