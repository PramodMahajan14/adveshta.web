import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarDays, Clock, Plus, Wallet } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Pills, SearchBox, TableFooter } from '@/components/ui/listTools'
import { StatCard } from '@/components/ui/StatCard'
import { TableCard } from '@/components/ui/TableCard'
import { formatDateShort, formatMoney } from '@/lib/format'
import { useDebounce } from '@/lib/hooks/useDebounce'
import { useTrades, useTradeSummary, WORDS, type Kind, type TradeRow } from './api'
import { openPayment } from './PaymentForm'

export function statusBadge(r: { isCancelled: boolean; due: number; paid: number }) {
  if (r.isCancelled) return <Badge tone="neutral">Cancelled</Badge>
  if (r.due <= 0) return <Badge tone="success" dot>Paid</Badge>
  return r.paid > 0 ? <Badge tone="warning" dot>Part paid</Badge> : <Badge tone="danger" dot>Unpaid</Badge>
}

export function TradePage({ kind }: { kind: Kind }) {
  const words = WORDS[kind]
  const navigate = useNavigate()
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const { data, isLoading, isError, refetch } = useTrades(kind, { pageNumber: page, pageSize, search: useDebounce<string>(search), status })
  const summary = useTradeSummary(kind).data
  const rows: TradeRow[] = data?.data ?? []
  const total = data?.totalCount ?? 0

  return (
    <>
      <PageHeader breadcrumb={[{ label: 'Home', to: '/dashboard' }, { label: words.list }]} title={words.list}
        subtitle={kind === 'sale' ? 'Invoices you raised and money to collect.' : 'Goods you bought and money to pay.'}
        actions={<Button leftIcon={<Plus />} onClick={() => navigate(`${words.path}/new`)}>New {words.one.toLowerCase()}</Button>} />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <StatCard icon={<Wallet />} value={formatMoney(summary?.today)} label="Today" className="!p-4" />
        <StatCard icon={<CalendarDays />} tone="info" value={formatMoney(summary?.month)} label="This month" className="!p-4" />
        <StatCard icon={<Clock />} tone="warning" value={formatMoney(summary?.due)} label={`To ${kind === 'sale' ? 'collect' : 'pay'} · ${summary?.dueCount ?? 0} bills`} className="!p-4" />
      </div>

      <TableCard title={`${words.doc} list`} subtitle={`${total} in total`}
        actions={<SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder={`Number or ${words.party.toLowerCase()}`} />}
        toolbar={<Pills value={status} onChange={(v) => { setStatus(v); setPage(1) }}
          options={[{ value: 'all', label: 'All' }, { value: 'due', label: 'Due' }, { value: 'paid', label: 'Paid' }, { value: 'cancelled', label: 'Cancelled' }]} />}
        columns={[{ label: 'Number' }, { label: 'Date' }, { label: words.party }, { label: 'Status' }, { label: 'Total', right: true }, { label: 'Due', right: true }, { label: 'Actions', right: true }]}
        loading={isLoading} error={isError} onRetry={() => void refetch()} empty={!rows.length} emptyText={`No ${words.list.toLowerCase()} here`}
        footer={<TableFooter page={page} pageSize={pageSize} total={total} totalPages={data?.totalPages ?? 0} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1) }} />}>
        {rows.map((r) => (
          <tr key={r.id} className="cursor-pointer hover:bg-sunken/60" onClick={(e) => { if (!(e.target as HTMLElement).closest('a, button')) navigate(`${words.path}/${r.id}`) }}>
            <td><Link to={`${words.path}/${r.id}`} className="font-semibold text-brand-600">{r.number}</Link>
              <div className="text-[11.5px] text-fg-subtle">{r.items} {r.items === 1 ? 'product' : 'products'}{r.referenceNo && ` · Bill ${r.referenceNo}`}</div></td>
            <td className="whitespace-nowrap">{formatDateShort(r.date)}</td>
            <td>{r.partyName ?? 'Walk-in customer'}</td>
            <td>{statusBadge(r)}</td>
            <td className="text-right font-semibold tabular-nums">{formatMoney(r.total)}</td>
            <td className="text-right tabular-nums">{r.due > 0 ? formatMoney(r.due) : '—'}</td>
            <td className="text-right">
              {r.due > 0
                ? <Button size="sm" variant="secondary" onClick={() => openPayment(kind, { documentId: r.id, title: `${r.number} · ${r.partyName}`, due: r.due })}>{kind === 'sale' ? 'Receive' : 'Pay'}</Button>
                : <Button size="sm" variant="ghost" onClick={() => navigate(`${words.path}/${r.id}`)}>View</Button>}
            </td>
          </tr>
        ))}
      </TableCard>
    </>
  )
}
