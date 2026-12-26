import { Fragment, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ExternalLink, MoreVertical, Pencil, Plus, RotateCcw, Store, Trash2, TriangleAlert, Truck, Users } from 'lucide-react'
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
import { Switch } from '@/components/ui/Switch'
import { cn } from '@/lib/cn'
import { useDebounce } from '@/lib/hooks/useDebounce'
import { useExpandedRows } from '@/lib/hooks/useExpandedRows'
import { useParties, useParty, usePartyStatus, type PartyRow, type PartyType } from './api'
import { confirmStatus } from './confirmStatus'

const crumbs = [{ label: 'Home', to: '/dashboard' }, { label: 'Parties' }]

export function PartiesPage() {
  const navigate = useNavigate()
  const [type, setType] = useState<PartyType>('all')
  const [search, setSearch] = useState('')
  const [deleted, setDeleted] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const { data, isLoading, isFetching, isError, refetch } = useParties({ pageNumber: page, pageSize, search: useDebounce<string>(search), type, isActive: !deleted })
  const rows = data?.data ?? []
  const total = data?.totalCount ?? 0
  const { open, toggle } = useExpandedRows()
  const filtered = !!search || deleted || type !== 'all'
  // Deleting the last row of a page would leave it empty.
  if (data && !isFetching && page > 1 && page > data.totalPages) setPage(Math.max(1, data.totalPages))
  const show = (next: PartyType) => { setType(next); setPage(1) }

  return (
    <>
      <PageHeader breadcrumb={crumbs} title="Customers and suppliers" subtitle="Everyone you sell to and buy from."
        actions={<Button leftIcon={<Plus />} onClick={() => navigate(type === 'all' ? '/parties/new' : `/parties/new?type=${type}`)}>New party</Button>} />

      <Summary active={type} onPick={show} />

      <Card className="overflow-hidden">
        <CardHeader title="Party list" subtitle={`${total} ${total === 1 ? 'party' : 'parties'} · click a row to see addresses and contacts`}
          actions={<SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Name, phone or GSTIN" />} />
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4 max-sm:px-4">
          <Pills<PartyType> value={type} onChange={show}
            options={[{ value: 'all', label: 'All' }, { value: 'customer', label: 'Customers' }, { value: 'supplier', label: 'Suppliers' }]} />
          <label className="flex items-center gap-2 text-[12.6px] text-fg-muted">
            <Switch checked={deleted} onChange={(v) => { setDeleted(v); setPage(1) }} aria-label="Show deleted parties" />Show deleted
          </label>
        </div>

        {isError ? (
          <EmptyState icon={<TriangleAlert />} title="Parties could not be loaded" description="Check that the API is running and up to date."
            action={<Button variant="secondary" onClick={() => void refetch()}>Try again</Button>} />
        ) : isLoading ? (
          <div className="flex flex-col gap-2 px-6 py-5">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
        ) : !rows.length ? (
          <EmptyState icon={<Users />} title={filtered ? 'Nothing matches' : 'No customers or suppliers yet'}
            description={filtered ? 'Try another search or filter.' : 'Add the people you sell to and buy from.'}
            action={filtered ? undefined : <Button leftIcon={<Plus />} onClick={() => navigate('/parties/new')}>New party</Button>} />
        ) : (
          <div aria-busy={isFetching} className={cn('px-6 py-5 transition-opacity max-sm:px-4', isFetching && 'opacity-60')}>
            <div>
              <table className="w-full border-collapse text-[12.8px]">
                <thead className="bg-sunken">
                  <tr className="text-left text-[11px] uppercase tracking-[.04em] text-fg-subtle">
                    <th className="w-12 py-3 pl-4"><span className="sr-only">Details</span></th>
                    <th className="px-3 py-3 font-bold">Name</th>
                    <th className="hidden px-4 py-3 font-bold sm:table-cell">Type</th>
                    <th className="hidden px-4 py-3 font-bold md:table-cell">Phone</th>
                    <th className="hidden px-4 py-3 font-bold xl:table-cell">Email</th>
                    <th className="hidden px-4 py-3 font-bold lg:table-cell">City</th>
                    <th className="py-3 pl-3 pr-4 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => {
                    const expanded = open.has(p.id)
                    return (
                      <Fragment key={p.id}>
                        <tr onClick={(e) => { if (!(e.target as HTMLElement).closest('a, button, [role=menu]')) toggle(p.id) }}
                          className={cn('cursor-pointer border-t border-line hover:bg-sunken/60', expanded && 'bg-sunken/60')}>
                          <td className="py-3.5 pl-4"><RowToggle expanded={expanded} label={p.name} onClick={() => toggle(p.id)} /></td>
                          <td className="px-3 py-3.5">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-[11.5px] font-bold text-brand-700">{p.name.slice(0, 2).toUpperCase()}</span>
                              <div className="min-w-0">
                                <Link to={`/parties/${p.id}`} className="text-[13px] font-semibold hover:text-brand-600">{p.name}</Link>
                                <div className="text-[11.8px] text-fg-muted md:hidden">{p.phone}</div>
                              </div>
                            </div>
                          </td>
                          <td className="hidden px-4 py-3.5 sm:table-cell"><Types party={p} /></td>
                          <td className="hidden px-4 py-3.5 tabular-nums md:table-cell">{p.phone ?? '—'}</td>
                          <td className="hidden px-4 py-3.5 xl:table-cell">{p.email ?? '—'}</td>
                          <td className="hidden px-4 py-3.5 lg:table-cell">{p.city ?? '—'}</td>
                          <td className="py-3.5 pl-3 pr-4"><Actions party={p} /></td>
                        </tr>
                        {expanded && (
                          <tr className="bg-sunken/60">
                            <td colSpan={7} className="px-4 pb-5 pt-1 sm:pl-[60px]"><Details party={p} /></td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <TableFooter page={page} pageSize={pageSize} total={total} totalPages={data?.totalPages ?? 0} onPage={setPage}
          onPageSize={(n) => { setPageSize(n); setPage(1) }} />
      </Card>
    </>
  )
}

/** Active totals; each card also filters the list. */
function Summary({ active, onPick }: { active: PartyType; onPick: (t: PartyType) => void }) {
  const count = { pageNumber: 1, pageSize: 1, search: '', isActive: true }
  const all = useParties({ ...count, type: 'all' }).data?.totalCount
  const customers = useParties({ ...count, type: 'customer' }).data?.totalCount
  const suppliers = useParties({ ...count, type: 'supplier' }).data?.totalCount
  const cards: { type: PartyType; label: string; value: number | undefined; icon: ReactNode; tone: StatTone }[] = [
    { type: 'all', label: 'All parties', value: all, icon: <Users />, tone: 'brand' },
    { type: 'customer', label: 'Customers', value: customers, icon: <Store />, tone: 'success' },
    { type: 'supplier', label: 'Suppliers', value: suppliers, icon: <Truck />, tone: 'info' },
  ]

  return (
    <div className="mb-4 grid grid-cols-3 gap-3">
      {cards.map((c) => (
        <button key={c.type} type="button" aria-pressed={c.type === active} onClick={() => onPick(c.type)} className="text-left">
          <StatCard icon={c.icon} tone={c.tone} value={c.value ?? '…'} label={c.label} className={cn('h-full !p-4', c.type === active && 'border-brand-400')} />
        </button>
      ))}
    </div>
  )
}

function Types({ party }: { party: PartyRow }) {
  return (
    <div className="flex flex-wrap gap-1">
      {party.isCustomer && <Badge tone="success">Customer</Badge>}
      {party.isSupplier && <Badge tone="info">Supplier</Badge>}
    </div>
  )
}

const heading = 'm-0 mb-1 text-[11px] font-bold uppercase tracking-[.05em] text-fg-subtle'

/** Loaded only when a row is opened. */
function Details({ party }: { party: PartyRow }) {
  const { data, isLoading } = useParty(party.id)
  if (isLoading) return <Skeleton className="h-16 w-full" />
  if (!data) return <p className="m-0 text-[12.6px] text-danger">Details could not be loaded.</p>

  return (
    <div className="border-t border-line pt-4">
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <section>
          <h3 className={heading}>Addresses</h3>
          {!data.addresses.length && <p className="m-0 text-[12.6px] text-fg-subtle">No address added.</p>}
          {data.addresses.map((a, i) => (
            <div key={i} className="border-b border-line py-2 last:border-0">
              <div className="font-semibold">{a.label || 'Address'} {a.isDefault && <span className="font-normal text-fg-subtle">· main</span>}</div>
              <div className="text-fg-muted">{[a.line1, a.city, a.state, a.pincode].filter(Boolean).join(', ')}</div>
            </div>
          ))}
        </section>
        <section>
          <h3 className={heading}>Contact people</h3>
          {!data.contacts.length && <p className="m-0 text-[12.6px] text-fg-subtle">No contact added.</p>}
          {data.contacts.map((c, i) => (
            <div key={i} className="border-b border-line py-2 last:border-0">
              <div className="font-semibold">{c.name} {c.designation && <span className="font-normal text-fg-subtle">· {c.designation}</span>}</div>
              <div className="text-fg-muted">{[c.phone, c.email].filter(Boolean).join(' · ') || '—'}</div>
            </div>
          ))}
        </section>
      </div>
      {data.gstin && <p className="m-0 mt-3 text-fg-muted">GSTIN <span className="font-mono font-semibold text-fg">{data.gstin}</span></p>}
    </div>
  )
}

function Actions({ party }: { party: PartyRow }) {
  const navigate = useNavigate()
  const { mutateAsync: setStatus } = usePartyStatus()

  return (
    <div className="flex items-center justify-end gap-1.5">
      {party.isActive
        ? <Button size="sm" variant="secondary" leftIcon={<Pencil />} onClick={() => navigate(`/parties/${party.id}/edit`)}>Edit</Button>
        : <Button size="sm" variant="secondary" leftIcon={<RotateCcw />} onClick={() => confirmStatus(party, setStatus)}>Restore</Button>}
      <DropdownMenu align="end" trigger={<IconButton type="button" size="sm" icon={<MoreVertical className="size-4" />} aria-label={`More actions for ${party.name}`} />}>
        <MenuItem icon={<ExternalLink />} onClick={() => navigate(`/parties/${party.id}`)}>Open details</MenuItem>
        {party.isActive && <MenuItem icon={<Trash2 />} danger onClick={() => confirmStatus(party, setStatus)}>Delete</MenuItem>}
      </DropdownMenu>
    </div>
  )
}
